# ProofShift submission packet

The entry is ready for the team owner to fill in. The team target is **11:40 p.m. IST, 23 December 2026**. The organizer publishes **11:59 p.m. IST** as the closing time. [Open the submission form](https://www.wemakedevs.org/hackathons/nightshift/submit) · [Official schedule](https://www.wemakedevs.org/hackathons/nightshift/schedule) · [Official rules](https://www.wemakedevs.org/hackathons/nightshift/rules)

## Copy into the form

| Field | Value |
| --- | --- |
| Project name | ProofShift |
| Team | Rockerzzz. Use the member details shown in the registered account. |
| Repository | [Ashwath-Raj/Rockerzz-Night-Shift-](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-) |
| License | MIT |
| Current main SHA | `68518958ca416ab1d01b180530ff242ffecb8f06` |
| SonarQube project | [ProofShift on SonarQube Cloud](https://sonarcloud.io/dashboard?id=Ashwath-Raj_Rockerzz-Night-Shift&branch=main) |
| Exact main gate proof | [Passing SonarQube check on the submitted revision](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/runs/158572089570) |
| Six-hour log | [Public timestamped event log](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/blob/main/runs/qualification/qualification-GwFlah/events.jsonl) or [public terminal transcript](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/blob/main/runs/qualification/qualification-GwFlah/terminal.log) if the field asks for console logs. Local copies are bundled in [qualification-GwFlah](qualification-GwFlah/README.md). |
| Run ID and source SHA | `qualification-GwFlah` · `63d040775896c0d03a11699c0ae8b38454aaa537` · 6 h 2 min 5 s |
| Morning report | [Published Moth report](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/blob/main/REPORT.md) |
| Demo video | [ProofShift-submission.mp4](ProofShift-submission.mp4), exactly **2:55**. Use the [direct public MP4](https://raw.githubusercontent.com/Ashwath-Raj/Rockerzz-Night-Shift-/codex/submission-packet/submission/ProofShift-submission.mp4) if the form accepts a file URL. If it requires a video hosting service, upload the same MP4 there. |
| Feedback | [Copy-ready Tirion and Omega feedback](TIRION_AND_OMEGA_FEEDBACK.md) |

## Short description

ProofShift helps payments engineers reproduce and repair duplicate refunds after a lost acknowledgement. Omega coordinates bounded refund investigations. Tirion writes an isolated repair and regression test. An independent replay oracle checks that each approved entitlement posts exactly once. Moth links findings to their original evidence and source revisions, with SQLite or Neo4j graph retrieval. The demo shows a real hosted repair, a full stop and restart from the same checkpoint, and the exact-main SonarQube gate.

## Scope and tool disclosure

ProofShift uses Future AGI Omega, Sonar Tirion, SonarQube Cloud, and Google Gemini 3.1 Flash-Lite for the filmed hosted repair. Payments are simulated. The published six-hour qualification verified an existing repair on `63d0407` and checked **493,265,664** simulated histories across **448** campaigns. The hosted video proof ran separately on current main as `repair-Ygab0g`. Its candidate passed independent local verification and still needs separate SonarQube analysis and human review.

## When you submit

1. Sign in with the registered team's account. Confirm the members and required declarations.
2. Upload the video or provide a viewer-accessible link. Check it while signed out if the portal uses an external link.
3. Paste the archived qualification link and keep its original SHA visible. Add the current main SonarQube link in its own field.
4. Submit the Tirion and Omega feedback the organizer asks for. Keep the portal receipt, ID or confirmation screenshot after you submit.

[Verification details](VERIFICATION.md) · [Hosted repair handover](hosted-repair/report.md) · [Video captions](ProofShift-captions.srt) · [File checksums](SHA256SUMS)
