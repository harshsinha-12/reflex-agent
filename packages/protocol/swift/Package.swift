// swift-tools-version: 6.0
import PackageDescription

let package = Package(
  name: "ReflexProtocol",
  // Placeholder until the minimum macOS version is decided in S1.1.
  platforms: [.macOS(.v14)],
  products: [.library(name: "ReflexProtocol", targets: ["ReflexProtocol"])],
  targets: [
    .target(name: "ReflexProtocol"),
    .testTarget(name: "ReflexProtocolTests", dependencies: ["ReflexProtocol"]),
  ]
)
