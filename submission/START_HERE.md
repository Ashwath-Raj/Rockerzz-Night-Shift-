# ProofShift submission packet

Team Rockerzzz · [WeMakeDevs submission form](https://www.wemakedevs.org/hackathons/nightshift/submit) · [Official schedule](https://www.wemakedevs.org/hackathons/nightshift/schedule)

The signed-in Night Shift portal showed **Rockerzzz with two registered team members** on 23 December 2026. The submission form has no separate registration confirmation field. [View the team panel while signed in](https://www.wemakedevs.org/hackathons/nightshift)

## Nine required answers in form order

### 1. Project title

ProofShift

### 2. Demo video

https://youtu.be/L62LmHWf6cY

The public YouTube demo runs **2:55**. [Original MP4](ProofShift-submission.mp4) · [Timed captions](ProofShift-captions.srt)

### 3. GitHub repository

https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-

### 4. SonarQube Cloud project

https://sonarcloud.io/dashboard?id=Ashwath-Raj_Rockerzz-Night-Shift&branch=main

[Passing quality gate on main commit `2d91cab`](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/runs/158609045407), with 0 open issues

### 5. Run log

https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/blob/main/runs/qualification/qualification-GwFlah/events.jsonl

[Qualification summary and terminal transcript](qualification-GwFlah/README.md)

### 6. What chore do your agents take care of, and how do they work?

ProofShift investigates duplicate refunds after a lost acknowledgement. Omega’s Cartographer prioritizes a failure mode and its Investigator reproduces the duplicate. Tirion writes a repair and a regression case in an isolated workspace. An independent replay checks whether each approved refund posts exactly once, and Moth produces a morning report with source revisions and evidence links. The workflow checks the SonarQube Cloud verdict for the exact revision. During the demo we stop the foreground process with Ctrl+C and run the printed resume command. Omega restores the same checkpoint, retains both Tirion edits, and completes verification without repeating agent calls or edits.

### 7. How far did you take Tirion, Omega and SonarQube?

Select **Better — Omega agents also read SonarQube results and act on them**.

Evidence: the Cartographer receives the SonarQube result for main in its prompt, and a failed gate stops the run before any agent starts. Separately, SonarQube found an issue on main, Tirion fixed it, and SonarQube passed [PR #37](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/pull/37) before it was merged. That fix was a direct Tirion session and was not started by an Omega agent.

### 8. What did you like about Tirion, and what would you improve?

Tirion was reliable with a hosted model. With Gemini 3.1 Flash-Lite it wrote the refund fix and a regression test on the first try, in about 29 and 4 seconds. Earlier, SonarQube failed our PR #1 with three security issues. Tirion wrote the URL validation helper used in the fix, and the gate then passed with zero new issues. Today it also fixed a SonarQube finding on main (PR #37) on the first try.

It struggled with a small local model (Gemma 4 on a laptop CPU). On 22 December, 9 of 12 attempts at a one-line fix hit our 210-second limit. In several, Tirion had already changed the file, then a tool call was denied and it kept going until time ran out.

Improvements: (1) finish early or return the partial edit when time runs out; (2) report "timeout" instead of "interrupted by termination signal (SIGTERM)"; (3) make the JSON counters agree, because we saw `tools.denials: 1` with `permissions.denied: 0`; (4) use less context, as one small edit used 36,000 to 46,000 input tokens.

### 9. What did you like about Omega, and what would you improve?

Checkpoints were the best part. We killed the whole program during verification, and Omega resumed at that step without repeating an agent call or a Tirion edit. It also ran 448 campaigns over 6 hours 2 minutes unattended.

The hard part was steps that change files. An interrupted step can run again, so we built our own intent and receipt files to avoid repeating an edit, and our own code to validate a checkpoint before resuming. When an edit step failed, the failed checkpoint listed no next step.

Improvements: (1) built-in run-once protection for tools with side effects; (2) a retry option from the failed step; (3) a built-in checkpoint validator; (4) a view showing which steps were restored, reused and newly run.

## Optional morning report

https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/blob/main/REPORT.md

## Evidence and scope

The six-hour qualification ran unattended for **6 h 2 min 5 s** on `63d0407`, completing **448** campaigns over **493,265,664** simulated refund histories. The video shows a separate hosted repair, `repair-Ygab0g`, using Omega with Gemini 3.1 Flash-Lite and Tirion. That repair passed independent local replay and still needs its own SonarQube verdict and human review.

[Verification notes](VERIFICATION.md) · [Hosted repair evidence](hosted-repair/report.md) · [Sponsor feedback evidence](TIRION_AND_OMEGA_FEEDBACK.md) · [File checksums](SHA256SUMS)
