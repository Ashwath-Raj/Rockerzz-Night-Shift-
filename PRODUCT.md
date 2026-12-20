# Product

## Platform
ProofShift is a browser workbench for an engineer reviewing an autonomous reliability investigation after an overnight shift. It also supports a teammate observing a recovery drill on a phone.

## Stack
The repository started with design and architecture documents. The workbench uses React and TypeScript on Vite. A deterministic typed example supplies the records until a read-only evidence API exists.

## Users and purpose
A developer needs to identify the first incorrect business effect, understand whether a patch addresses it, and audit the work that survived a restart. The important distinction is between delivery identity and refund entitlement. A delayed acknowledgement can lead to two deliveries for one entitlement.

## Evidence on hand
The example in the [README](README.md) specifies a capture of 1,000 cents, refunds A and B worth 300 and 200 cents, and an erroneous 800-cent total. The fixture expands that example into a trace. All operational displays carry a demo label. Sponsor results and live execution are unavailable.

## Operating constraints
Moth links back to the underlying records. A developer can record a local review preference. Merge, approval signing, activation, agent control and credential access remain outside this client. A local decision confers no authority. Follow [ADR 001](docs/001-developer-controlled-evolution.md) for future integration.

## Product principles
Show the original and candidate at the same event. Label gaps in evidence. Use direct, addressable navigation, keyboard controls, readable text equivalents and user-controlled playback. Make the most frequent diagnostic task accessible in one screen.
