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

[Passing quality gate on main commit `6851895`](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/runs/158572089570)

### 5. Run log

https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/blob/main/runs/qualification/qualification-GwFlah/events.jsonl

[Qualification summary and terminal transcript](qualification-GwFlah/README.md)

### 6. What chore do your agents take care of, and how do they work?

ProofShift investigates duplicate refunds after a lost acknowledgement. Omega’s Cartographer prioritizes a failure mode and its Investigator reproduces the duplicate. Tirion writes a repair and a regression case in an isolated workspace. An independent replay checks whether each approved refund posts exactly once, and Moth produces a morning report with source revisions and evidence links. The workflow checks the SonarQube Cloud verdict for the exact revision. During the demo we stop the foreground process with Ctrl+C and run the printed resume command. Omega restores the same checkpoint, retains both Tirion edits, and completes verification without repeating agent calls or edits.

### 7. How far did you take Tirion, Omega and SonarQube?

Select **Better — Omega agents also read SonarQube results and act on them**.

### 8. What did you like about Tirion, and what would you improve?

Tirion wrote the refund identity fix and a separate regression case for distinct partial refunds. Both validated edits survived a full stop, and independent replay passed 3,354 schedules and 107,328 additional simulated histories. A machine-readable handoff showing changed files, validation warnings, and the exact checkpoint would make interrupted repairs easier to review.

### 9. What did you like about Omega, and what would you improve?

Omega restored the same checkpoint after we stopped the full foreground process. It completed verification without repeating an agent call or Tirion edit. An operator view showing the restored checkpoint, reused steps, and newly completed work together would make recovery easier to audit.

## Optional morning report

https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/blob/main/REPORT.md

## Evidence and scope

The six-hour qualification ran unattended for **6 h 2 min 5 s** on `63d0407`, completing **448** campaigns over **493,265,664** simulated refund histories. The video shows a separate hosted repair, `repair-Ygab0g`, using Omega with Gemini 3.1 Flash-Lite and Tirion. That repair passed independent local replay and still needs its own SonarQube verdict and human review.

[Verification notes](VERIFICATION.md) · [Hosted repair evidence](hosted-repair/report.md) · [Sponsor feedback evidence](TIRION_AND_OMEGA_FEEDBACK.md) · [File checksums](SHA256SUMS)
