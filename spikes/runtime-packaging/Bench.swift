import Darwin
import Foundation

#if EMBED_JSC
import JavaScriptCore
#endif

struct BenchmarkError: Error, CustomStringConvertible {
    let description: String
    init(_ description: String) { self.description = description }
}

protocol Connection: AnyObject {
    var pid: pid_t { get }
    func exchange(_ request: Data) throws -> Data
}

#if EMBED_JSC
final class Bridge: Connection {
    let context: JSContext
    let handler: JSValue
    var pid: pid_t { getpid() }

    init(source: String) throws {
        guard let context = JSContext() else { throw BenchmarkError("JSContext creation failed") }
        context.evaluateScript(source)
        if let exception = context.exception {
            throw BenchmarkError("JavaScript setup: \(exception)")
        }
        guard let handler = context.objectForKeyedSubscript("handleLine"), !handler.isUndefined else {
            throw BenchmarkError("JavaScript handler is unavailable")
        }
        self.context = context
        self.handler = handler
    }

    func exchange(_ request: Data) throws -> Data {
        let reply = handler.call(withArguments: [String(decoding: request, as: UTF8.self)])
        if let exception = context.exception {
            throw BenchmarkError("JavaScript request: \(exception)")
        }
        guard let reply = reply?.toString() else { throw BenchmarkError("Missing JavaScript reply") }
        return Data(reply.utf8)
    }

    func capabilities() throws -> String {
        let result = context.objectForKeyedSubscript("checkCapabilities")?.call(withArguments: [])
        guard context.exception == nil, let result = result?.toString() else {
            throw BenchmarkError("JavaScript capability probe failed")
        }
        return result
    }
}
#else
final class UnixConnection: Connection {
    private let child: Process
    private let fd: Int32
    private var readBuffer = [UInt8](repeating: 0, count: 64 * 1024)
    var pid: pid_t { child.processIdentifier }

    init(executable: String, path: String) throws {
        var address = sockaddr_un()
        address.sun_family = sa_family_t(AF_UNIX)
        let pathBytes = Array(path.utf8) + [0]
        guard pathBytes.count <= MemoryLayout.size(ofValue: address.sun_path) else {
            throw BenchmarkError("Unix socket path is too long")
        }
        withUnsafeMutableBytes(of: &address.sun_path) { $0.copyBytes(from: pathBytes) }
        let addressSize = MemoryLayout<sockaddr_un>.size
        address.sun_len = UInt8(addressSize)

        let child = Process()
        child.executableURL = URL(fileURLWithPath: executable)
        child.arguments = ["serve", path]
        try child.run()
        do {
            fd = try Self.connectToChild(child, address: &address, addressSize: addressSize)
        } catch {
            if child.isRunning { child.terminate() }
            child.waitUntilExit()
            _ = unlink(path)
            throw error
        }
        self.child = child
    }

    private static func connectToChild(
        _ child: Process, address: inout sockaddr_un, addressSize: Int
    ) throws -> Int32 {
        let deadline = now() + 5_000_000_000
        while now() < deadline && child.isRunning {
            let fd = socket(AF_UNIX, SOCK_STREAM, 0)
            guard fd >= 0 else { throw BenchmarkError("socket errno \(errno)") }
            let result = withUnsafePointer(to: &address) {
                $0.withMemoryRebound(to: sockaddr.self, capacity: 1) {
                    connect(fd, $0, socklen_t(addressSize))
                }
            }
            if result == 0 {
                var noSignal: Int32 = 1
                var timeout = timeval(tv_sec: 5, tv_usec: 0)
                guard setsockopt(fd, SOL_SOCKET, SO_NOSIGPIPE, &noSignal, socklen_t(MemoryLayout.size(ofValue: noSignal))) == 0,
                      setsockopt(fd, SOL_SOCKET, SO_RCVTIMEO, &timeout, socklen_t(MemoryLayout.size(ofValue: timeout))) == 0,
                      setsockopt(fd, SOL_SOCKET, SO_SNDTIMEO, &timeout, socklen_t(MemoryLayout.size(ofValue: timeout))) == 0 else {
                    let failure = errno
                    close(fd)
                    throw BenchmarkError("setsockopt errno \(failure)")
                }
                return fd
            }
            let failure = errno
            close(fd)
            guard failure == ENOENT || failure == ECONNREFUSED else {
                throw BenchmarkError("connect errno \(failure)")
            }
            usleep(200)
        }
        throw BenchmarkError("Runtime did not listen within five seconds or exited")
    }

    deinit {
        close(fd)
        if child.isRunning { child.terminate() }
        child.waitUntilExit()
        if let path = child.arguments?.last { _ = unlink(path) }
    }

    func exchange(_ request: Data) throws -> Data {
        try request.withUnsafeBytes { bytes in
            guard let base = bytes.baseAddress else { throw BenchmarkError("Empty request") }
            var written = 0
            while written < bytes.count {
                let count = send(fd, base.advanced(by: written), bytes.count - written, 0)
                if count == -1 && errno == EINTR { continue }
                guard count > 0 else { throw BenchmarkError("send errno \(errno)") }
                written += count
            }
        }
        var reply = Data()
        while reply.count <= 128 * 1024 {
            let count = read(fd, &readBuffer, readBuffer.count)
            if count == -1 && errno == EINTR { continue }
            guard count > 0 else { throw BenchmarkError("read count \(count), errno \(errno)") }
            reply.append(contentsOf: readBuffer.prefix(count))
            if reply.last == 10 { return reply } // One outstanding NDJSON message.
        }
        throw BenchmarkError("Response exceeded the fixture limit")
    }
}
#endif

func now() -> UInt64 { DispatchTime.now().uptimeNanoseconds }

func load() throws -> String {
    var loads = [Double](repeating: 0, count: 3)
    guard getloadavg(&loads, Int32(loads.count)) == loads.count else {
        throw BenchmarkError("Could not read load average")
    }
    return loads.map { String(format: "%.2f", $0) }.joined(separator: "/")
}

func rss(_ pid: pid_t) throws -> Int {
    let ps = Process()
    let output = Pipe()
    ps.executableURL = URL(fileURLWithPath: "/bin/ps")
    ps.arguments = ["-o", "rss=", "-p", String(pid)]
    ps.standardOutput = output
    try ps.run()
    let data = output.fileHandleForReading.readDataToEndOfFile()
    ps.waitUntilExit()
    guard ps.terminationStatus == 0,
          let kib = Int(String(decoding: data, as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines)) else {
        throw BenchmarkError("Could not read resident size")
    }
    return kib
}

func summarize(_ label: String, _ samples: [Double]) {
    let sorted = samples.sorted()
    let count = sorted.count
    let median = (sorted[(count - 1) / 2] + sorted[count / 2]) / 2
    let p95 = sorted[Int(ceil(0.95 * Double(count))) - 1]
    let mean = sorted.reduce(0, +) / Double(count)
    let variance = sorted.reduce(0) { $0 + pow($1 - mean, 2) } / Double(count - 1)
    print(String(format: "%@ n=%d median=%.4f p95=%.4f sd=%.4f min=%.4f max=%.4f ms variance=%.6g ms^2",
                 label, count, median, p95, sqrt(variance), sorted[0], sorted[count - 1], variance))
}

let ping = Data("{\"op\":\"ping\"}\n".utf8)
let pong = Data("{\"op\":\"pong\"}\n".utf8)
let echoRequests = [1024, 102400].map {
    Data(("{\"op\":\"echo\",\"payload\":\"" + String(repeating: "x", count: $0) + "\"}\n").utf8)
}

func measure(_ connection: Connection, request: Data, expected: Data, since start: UInt64) throws -> Double {
    let reply = try connection.exchange(request)
    let elapsed = Double(now() - start) / 1_000_000
    guard reply == expected else { throw BenchmarkError("Incorrect NDJSON response") }
    return elapsed
}

func run() throws {
    let args = Array(CommandLine.arguments.dropFirst())
    guard let mode = args.first else { throw BenchmarkError("Missing benchmark mode") }
    let makeConnection: () throws -> any Connection
    #if EMBED_JSC
    let source = String(decoding: Data(base64Encoded: embeddedScript)!, as: UTF8.self)
    makeConnection = { try Bridge(source: source) }
    if mode == "capabilities" {
        print(try Bridge(source: source).capabilities())
        return
    }
    #else
    guard args.count == 3 else { throw BenchmarkError("Expected mode, executable and socket path") }
    makeConnection = { try UnixConnection(executable: args[1], path: args[2]) }
    #endif

    switch mode {
    case "cold":
        print("load-start \(try load())")
        let samples = try (0..<30).map { _ in
            let start = now()
            let connection = try makeConnection()
            return try measure(connection, request: ping, expected: pong, since: start)
        }
        summarize("first-pong", samples)
        print("load-end \(try load())")
    case "steady", "smoke":
        if mode == "steady" { print("load-start \(try load())") }
        let connection = try makeConnection()
        _ = try measure(connection, request: ping, expected: pong, since: now())
        if mode == "steady" {
            usleep(250_000)
            print("rss-idle \(try rss(connection.pid)) KiB")
        }
        for (label, request) in zip(["ping", "echo-1KiB", "echo-100KiB"], [ping] + echoRequests) {
            let expected = label == "ping" ? pong : request
            if mode == "smoke" {
                _ = try measure(connection, request: request, expected: expected, since: now())
                continue
            }
            for _ in 0..<20 {
                _ = try measure(connection, request: request, expected: expected, since: now())
            }
            let samples = try (0..<1000).map { _ in
                try measure(connection, request: request, expected: expected, since: now())
            }
            summarize(label, samples)
        }
        if mode == "steady" {
            print("rss-after \(try rss(connection.pid)) KiB")
            print("load-end \(try load())")
        }
    default:
        throw BenchmarkError("Unknown benchmark mode: \(mode)")
    }
}

do {
    try run()
} catch {
    FileHandle.standardError.write(Data("\(error)\n".utf8))
    exit(1)
}
