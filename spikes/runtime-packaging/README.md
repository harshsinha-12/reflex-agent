# S0.5 runtime packaging spike

Run `./spikes/runtime-packaging/measure.sh` (and `jit-check.sh`) from the repo root on arm64 macOS with the Command Line Tools, Node and npm. The script downloads pinned Bun 1.4.5 and postject 1.0.0-alpha.6 to a temporary directory, verifies the official Node 22.23.2 archive with SHA-256, and cleans up the directory and fixture server on exit. It needs internet access for those downloads and permission to bind local Unix and TCP sockets. It uses no provider credentials.

## Measured results

Apple M1 with 8 GiB RAM, macOS 27.0.1 (26A434), Swift 6.4 from the Command Line Tools. Two complete passes produced six batches per option, or 180 starts and 6,000 round trips per workload per option. Timing cells show the median of the batch medians and the median of the batch p95s. RSS cells show the median of each set of snapshots.

| Runtime        | File size (MiB) | RSS idle / after (MiB) |   First pong (ms) |       Ping (ms) | 1 KiB echo (ms) | 100 KiB echo (ms) |
| -------------- | --------------: | ---------------------: | ----------------: | --------------: | --------------: | ----------------: |
| Bun            |          84.535 |          18.91 / 72.66 | 19.4560 / 22.4275 | 0.0104 / 0.0352 | 0.0101 / 0.0238 |   0.2177 / 0.4810 |
| Node SEA       |         106.839 |          39.97 / 82.16 | 36.4981 / 40.8362 | 0.0162 / 0.0305 | 0.0175 / 0.0316 |   0.5605 / 0.8692 |
| JavaScriptCore |           0.102 |          9.73 / 245.06 |   0.3290 / 0.7433 | 0.0015 / 0.0018 | 0.0031 / 0.0079 |   0.0747 / 0.3270 |

Bun and Node SEA timings use Unix socket IPC. JavaScriptCore timings use an in-process bridge and its size includes the Swift host. The logical file sizes were 88,641,856 bytes for Bun, 112,028,944 bytes for Node SEA and 107,392 bytes for the JavaScriptCore host. Filesystem allocation was 88,645,632, 112,029,696 and 110,592 bytes, respectively. `otool -L` showed only macOS system library and framework dependencies for the measured files.

### Load and variability

| Pass / batch | Load at start (1/5/15 min) | Load at end (1/5/15 min) |
| ------------ | -------------------------- | ------------------------ |
| 1 / 1        | 4.56/6.41/8.41             | 4.31/6.30/8.35           |
| 1 / 2        | 4.31/6.30/8.35             | 3.80/6.12/8.26           |
| 1 / 3        | 3.80/6.12/8.26             | 3.74/6.07/8.23           |
| 2 / 1        | 6.41/6.80/8.30             | 5.95/6.69/8.24           |
| 2 / 2        | 5.95/6.69/8.24             | 5.63/6.62/8.20           |
| 2 / 3        | 5.63/6.62/8.20             | 5.73/6.61/8.18           |

The first batch showed long startup tails, so the full measurement was repeated. Both passes are included. The first batch of each pass had the largest first-pong observation for each option. Across both passes the maxima were 1,133.6 ms for Bun, 1,497.2 ms for Node SEA and 58.4 ms for JavaScriptCore. Startup includes any first-use system work encountered in the sample. The spike did not isolate the cause of the outliers.

The ranges below use the six batch summaries. SD is the within-batch sample standard deviation. The script also prints the sample variance for each batch in ms².

| Runtime        | First pong median range (ms) | First pong p95 range (ms) | First pong SD (ms) |  Ping SD (ms) | 1 KiB echo SD (ms) | 100 KiB echo SD (ms) |
| -------------- | ---------------------------: | ------------------------: | -----------------: | ------------: | -----------------: | -------------------: |
| Bun            |              17.3412-20.1560 |           20.2289-60.1578 |    1.4317-203.2481 | 0.0077-0.0582 |      0.0049-0.0126 |        0.0756-0.2898 |
| Node SEA       |              33.7957-37.4576 |           35.2150-80.6743 |    0.9987-266.4661 | 0.0154-0.0249 |      0.0116-0.0224 |        0.0936-0.2665 |
| JavaScriptCore |                0.2936-0.5764 |             0.6052-2.5335 |     0.5508-10.6063 | 0.0007-0.0258 |      0.0305-0.1478 |        0.0816-0.1433 |

Post-load RSS ranges were 71.91-76.25 MiB for Bun, 81.91-82.94 MiB for Node SEA and 229.30-245.20 MiB for the JavaScriptCore Swift host.

## Method

- One TypeScript handler parses newline-delimited JSON and returns a verified pong or exact echo. Bun and Node serve the same code over a Unix domain socket. Swift launches each runtime and connects as a client. JavaScriptCore embeds the bundled JavaScript in an optimized Swift executable and calls it on the same thread.
- Each of three batches rotates the option order. Each subprocess start sample begins before `Process.run()` and ends when Swift receives the first pong. The client retries connection every 200 microseconds until the socket is ready. Each JavaScriptCore start sample includes a fresh `JSContext`, script evaluation and first pong. There are 30 starts per option per batch. This measures fresh processes or contexts with ordinary OS caches.
- Each batch uses one fresh connection for steady state. After an initial ping and 250 ms idle, the harness captures RSS using `ps`. It runs 20 warmups and 1,000 sequential timed round trips for each of ping, 1 KiB echo and 100 KiB echo, then captures RSS again. Payload sizes exclude JSON framing. Timing starts with pre-encoded Swift request bytes and ends with the returned bytes. Exact response verification runs outside the timer. The signed capability probes run separately.
- Size is the logical byte count of the ad-hoc-signed Mach-O file. The Bun and Node entries exclude the common Swift client. The JavaScriptCore entry includes the Swift harness and script, and uses the system JavaScriptCore framework. The subprocess RSS covers only the runtime. JavaScriptCore RSS covers the entire Swift harness, including the context. RSS includes shared pages and the two snapshots do not capture peaks.
- The HTTPS fixture uses an ephemeral loopback port and a generated certificate trusted for the probe process via `NODE_EXTRA_CA_CERTS`. It releases the last chunk only after the runtime receives the first. Cancellation aborts an in-flight body read and verifies that the server sees the unfinished response close. The timer must fire after a delay. The SQLite probe inserts a skill in a file-backed FTS5 table, closes the database and checks the row via a parameterized search after reopening.
- Each artifact is verified with `codesign --verify --strict` and exercised with ordinary ad-hoc signing, Hardened Runtime without entitlements, and Hardened Runtime with only `com.apple.security.cs.allow-jit`. The script attempts the full capability probes for each signature on the socket binaries. The JavaScriptCore host checks which APIs are exposed by a bare context and exercises ping and echo.

## Capability and signing results

| Runtime        | Streaming HTTPS                        | Aborted read and server disconnect | Timer                  | File-backed SQLite/FTS5                                              | Hardened, no entitlements                   | Hardened, only `allow-jit`          |
| -------------- | -------------------------------------- | ---------------------------------- | ---------------------- | -------------------------------------------------------------------- | ------------------------------------------- | ----------------------------------- |
| Bun            | Pass                                   | Pass                               | Pass                   | Pass                                                                 | Ping, echoes and all probes pass            | Ping, echoes and all probes pass    |
| Node SEA       | Pass                                   | Pass                               | Pass                   | Pass                                                                 | Exits before listening. Direct probe traps. | Ping, echoes and all probes pass    |
| JavaScriptCore | `fetch` and `ReadableStream` undefined | `AbortController` undefined        | `setTimeout` undefined | No SQLite binding installed. `sqlite3` and `openDatabase` undefined. | Ping, echoes and context probe pass         | Ping, echoes and context probe pass |

All three artifacts ran after ordinary ad-hoc signing. Node needed `com.apple.security.cs.allow-jit` under Hardened Runtime for the tested binary and default flags. Bun and the JavaScriptCore host passed their probes without it, but passing is not the same as running at full speed (see below). Node also emitted an experimental SQLite warning during the runs.

### Bun needs `allow-jit` too

Run `./spikes/runtime-packaging/jit-check.sh`. It compiles a CPU-bound loop with Bun 1.4.5 and times it under each signature. Three rounds on the same machine:

| Signature                         | Numeric loop (ms) | Object and string loop (ms) |
| --------------------------------- | ----------------: | --------------------------: |
| Ad-hoc                            |             46-52 |                         4-5 |
| Hardened Runtime, no entitlements |         2408-2487 |                          22 |
| Hardened Runtime, `allow-jit`     |             46-73 |                         4-5 |

Without the entitlement the binary runs without error and roughly 50 times slower on the numeric loop, which is what a disabled JIT looks like. A release build must include `allow-jit`. The timing table above was measured with ad-hoc signing and no Hardened Runtime, so it matches the `allow-jit` configuration, not the one without entitlements. JavaScriptCore inside the Swift host was not timed this way.

## Limitations and recommendation

There was no complete menu bar app, app-bundle signing, Developer ID certificate, notarization, Gatekeeper distribution test or deployment to an older macOS version. Loopback HTTPS exercises streaming and cancellation without checking live providers or provider SDKs. The synthetic echo workload does not represent a full agent, concurrent traffic, sustained RSS, or production socket authentication and framing limits.

Use the Bun helper for the first Swift host, signed with `allow-jit`. It preserved the process boundary and passed the tested gateway and storage capabilities with the smaller helper and lower idle RSS of the two subprocess options. JavaScriptCore would require Swift bindings for the missing APIs and a different isolation model. Revisit Bun if a production gateway dependency, representative agent workloads, or release signing and deployment requirements change the tradeoff. See [proposed decision 0007](../../docs/decisions/0007-runtime-packaging.md).
