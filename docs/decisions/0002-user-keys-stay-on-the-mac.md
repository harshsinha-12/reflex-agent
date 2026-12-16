# 0002. User keys stay on the Mac

**Date:** 2026-12-16. **Status:** Accepted.

## Context

People on their own keys should not have to trust our servers with them, and the site says their requests do not pass through us.

## Decision

Keys stay in the macOS Keychain. The gateway runs inside the app for your own keys. The cloud gateway serves Pro only, with our key. Keys are never put in environment variables, child processes, tool arguments, logs or crash reports.

## Consequences

- Requests on your own key never touch our servers.
- No sync of keys between Macs.
- Spend tracking and caps happen on the Mac.
