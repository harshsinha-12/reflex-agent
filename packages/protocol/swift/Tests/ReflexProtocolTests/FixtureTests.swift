import Foundation
import Testing

@testable import ReflexProtocol

/// The same JSON files the TypeScript tests read.
private let fixtures = URL(fileURLWithPath: #filePath)
  .deletingLastPathComponent().appendingPathComponent("../../../fixtures").standardized

private func files(_ folder: String) throws -> [(type: String, url: URL)] {
  let root = fixtures.appendingPathComponent(folder)
  return try FileManager.default.contentsOfDirectory(atPath: root.path).sorted().flatMap { type in
    let directory = root.appendingPathComponent(type)
    return try FileManager.default.contentsOfDirectory(atPath: directory.path).sorted()
      .map { (type: type, url: directory.appendingPathComponent($0)) }
  }
}

private func roundTrip<T: Codable>(_ type: T.Type, _ data: Data) throws -> Data {
  try JSONEncoder().encode(JSONDecoder().decode(type, from: data))
}

private func reencode(_ type: String, _ data: Data) throws -> Data {
  switch type {
  case "Action": try roundTrip(Action.self, data)
  case "Outcome": try roundTrip(Outcome.self, data)
  case "Observation": try roundTrip(WorldObservation.self, data)
  case "ToolDescriptor": try roundTrip(ToolDescriptor.self, data)
  case "IPCMessage": try roundTrip(IPCMessage.self, data)
  default: throw CocoaError(.featureUnsupported)
  }
}

private func object(_ data: Data) throws -> NSDictionary {
  try #require(try JSONSerialization.jsonObject(with: data) as? NSDictionary)
}

@Test func validFixturesSurviveARoundTrip() throws {
  let all = try files("valid")
  #expect(!all.isEmpty)
  for file in all {
    let data = try Data(contentsOf: file.url)
    let after = try object(try reencode(file.type, data))
    #expect(after == (try object(data)), "\(file.url.lastPathComponent)")
  }
}

@Test func invalidFixturesAreRejected() throws {
  let all = try files("invalid")
  #expect(!all.isEmpty)
  for file in all {
    let data = try Data(contentsOf: file.url)
    #expect(throws: DecodingError.self, "\(file.url.lastPathComponent)") {
      try reencode(file.type, data)
    }
  }
}

@Test func secretsAreNotPrinted() {
  let message = IPCMessage.secretSet(SecretSet(id: "m1", provider: "openai", key: "test-secret"))
  var dumped = ""
  debugPrint(message, to: &dumped)
  #expect(!"\(message)".contains("test-secret"))
  #expect(!dumped.contains("test-secret"))
}
