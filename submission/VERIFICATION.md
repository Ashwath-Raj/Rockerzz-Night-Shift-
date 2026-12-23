# ProofShift submission verification

23 December 2026, IST. Current main is `2d91cab709f3cf369486f7f9c2f86b3ecc078619`, merged through [PR #38](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/pull/38). The [public repository](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-) is MIT-licensed. The exact main revision passed [SonarQube](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/runs/158609045407), [Linux x64 and ARM64 CI](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/actions/runs/51339983317), Windows and macOS compatibility checks. The full suite passed 25 refund and 246 night tests plus Chromium.

## What is verified

- **Graph retrieval.** Live Neo4j Community 5.26.19 imported the historical qualification and a verified worker rehearsal, returned the original citations and revisions, followed the recorded Git-backed cross-run link, and retained its graph after restart. Chromium demonstrated the Neo4j error during downtime and explicit SQLite selection. See [the graph runbook and test evidence](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/blob/main/docs/GRAPH_RETRIEVAL_NEO4J.md).
- **Historical qualification.** [`qualification-GwFlah`](qualification-GwFlah/README.md) ran on [`63d040775896c0d03a11699c0ae8b38454aaa537`](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/commit/63d040775896c0d03a11699c0ae8b38454aaa537). Its [committed public archive](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/tree/main/runs/qualification/qualification-GwFlah) reverified read-only at 6:02:05, 448 campaigns and 493,265,664 simulated histories. The verifier did not modify the archive.
- **Fresh qualification.** No new ID. The exact-host `bash scripts/team.sh qualify-check` passed after the main gate appeared. It performs static readiness checks and no model inference. Manual readiness still held: available memory was about 5.7 GiB, swap was full, and a sample showed active swap-out. The required cold/warm and worker drills were not started on the saturated host. Fewer than seven hours remained before the event deadline.
- **Hosted repair.** `repair-Ygab0g` ran on `6851895`. Later changes to main were a SonarQube fix, tests and documentation. Omega used Gemini 3.1 Flash-Lite; Tirion wrote the refund key and regression case. A full foreground interruption returned to the shell. The printed resume command restored checkpoint `4c3eeefa94e26c17`, retained the original two edits, passed 3,354 schedules and 107,328 additional histories, and made no repeated agent or Tirion calls after resume. The [cited handover](hosted-repair/report.md) records local verification. The separate candidate SonarQube verdict remains pending.
- **Video.** [Public YouTube demo](https://youtu.be/L62LmHWf6cY). [ProofShift-submission.mp4](ProofShift-submission.mp4) is 175.00 seconds, H.264 and AAC, 1280×720. It decoded end to end. The live repair edit and original-speed continuous stop/restart are included. Narration is captioned in the video and in [the caption sidecar](ProofShift-captions.srt). [SHA-256 manifest](SHA256SUMS). The raw terminal capture remains in the private recording workspace. This folder bundles the independently checked repair summary and the cited handover.

## Outstanding organizer steps

The [submission portal](https://www.wemakedevs.org/hackathons/nightshift/submit) requires the team's account. The [published schedule](https://www.wemakedevs.org/hackathons/nightshift/schedule) gives a 23:59 IST deadline. The [published rules](https://www.wemakedevs.org/hackathons/nightshift/rules) require a public repository, passing main quality gate, a logged six-hour run, a video of at most three minutes, and feedback. The signed-in form exposes nine required answers. See [START_HERE.md](START_HERE.md) for the answers in form order.

| Item | Current state |
| --- | --- |
| Demo video | Published on [YouTube](https://youtu.be/L62LmHWf6cY). YouTube Studio confirmed Public visibility. |
| Tirion feedback | Final answer ready to paste into the required Feedback field. [Tirion answer](TIRION_AND_OMEGA_FEEDBACK.md#tirion) |
| Omega feedback | Final answer ready to paste into the required Feedback field. [Omega answer](TIRION_AND_OMEGA_FEEDBACK.md#omega) |
| Team registration | The signed-in Night Shift team panel showed Rockerzzz with two members and a designated leader on 23 December 2026. The submission form has no separate registration confirmation field. [Night Shift team panel](https://www.wemakedevs.org/hackathons/nightshift) |
| Submission receipt and timestamp | No submission was made by this workflow. |
