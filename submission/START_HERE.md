# ProofShift submission packet

Team Rockerzzz · [WeMakeDevs submission form](https://www.wemakedevs.org/hackathons/nightshift/submit) · [Official schedule](https://www.wemakedevs.org/hackathons/nightshift/schedule)

The signed-in Night Shift portal showed **Rockerzzz with two registered team members** on 23 December 2026. The submission form has no separate registration confirmation field. [View the team panel while signed in](https://www.wemakedevs.org/hackathons/nightshift)

## Nine required answers in form order

### 1. Project title

ProofShift

### 2. Demo video

https://youtu.be/q-sj-55xFHQ

The public YouTube demo runs **2:11**. [Original MP4](ProofShift-submission.mp4) · [Timed captions](ProofShift-captions.srt)

### 3. GitHub repository

https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-

### 4. SonarQube Cloud project

https://sonarcloud.io/dashboard?id=Ashwath-Raj_Rockerzz-Night-Shift&branch=main

[Passing quality gate on main commit `530a107`](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/runs/158654778786), with 0 open issues

### 5. Run log

https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/blob/main/runs/qualification/qualification-GwFlah/events.jsonl

[Qualification summary and terminal transcript](qualification-GwFlah/README.md)

### 6. What chore do your agents take care of, and how do they work?

Imagine a shop refunds you $3. The payment goes through, but the confirmation gets lost. The system thinks it failed, tries again, and you get paid twice. Checking for that bug is boring work nobody wants to do, so we gave it to a night shift. (All our payments are simulated.)

We have two agents running on Omega. The Cartographer decides what to test first, like a lost confirmation. ProofShift then replays refunds until one gets paid twice, and saves the exact steps. Omega passes that to the Investigator, who works out why it happened and how it should be fixed.

Then Tirion writes the fix and a test for it. We only let it touch those two files. We don't just trust the fix, though. We replay thousands of retry orders against it, and check that the bug comes back when the fix is removed. In the morning there's a report waiting, with links to the evidence.

SonarQube gets a say too. If our main branch is failing its quality gate, the agents don't start at all. If it's passing, the Cartographer gets that result before it plans anything. A new fix stays on our computer until SonarQube and a person have checked it.

To pull the plug, we press Ctrl+C right after Omega saves its progress. Everything stops. Then we run the resume command, and it picks up from the same checkpoint and goes straight on with checking the fix. It doesn't ask the agents again, and Tirion doesn't redo its edits.

We also left the agents alone for 6 hours and 2 minutes. They got through 448 rounds of checking our existing fix, and nobody touched them.

### 7. How far did you take Tirion, Omega and SonarQube?

Select **Best — Omega agents hand every code change to Tirion, and nothing gets merged until SonarQube passes it**.

When our Omega agents find a bug, they never edit the code themselves. Omega hands the change to Tirion, which writes the fix and its test, and nothing else is allowed to touch those files.

SonarQube comes in twice. If our main branch is failing, the agents don't start. And a new fix isn't merged until SonarQube passes it and a person approves it. The fix in our demo is still waiting for that step, so we haven't merged it. We follow this rule ourselves; GitHub doesn't enforce it.

It has caught real problems too. SonarQube failed our first pull request with three security issues, and Tirion wrote a helper for the fix. It later flagged another issue, and [Tirion fixed that as well](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/pull/37). We started those two fixes ourselves; the agents don't pick up SonarQube issues on their own yet.

### 8. What did you like about Tirion, and what would you improve?

With a good hosted model, Tirion was great. We used Gemini 3.1 Flash-Lite, and it wrote our refund fix and the test for it on the first try. The fix took about 29 seconds and the test about 4. It also helped when SonarQube failed our first pull request with three security issues: Tirion wrote the URL check we used in the fix, and the next scan came back clean. Later SonarQube found one more issue, and Tirion got that right first time too.

It was a different story with a small local model. We tried Gemma 4 on a laptop CPU, and 9 out of 12 attempts at a one-line fix ran past our 210-second limit. The frustrating part was that Tirion had sometimes already made the change. Then a tool call got denied, and it kept going until time ran out.

A few things would have helped us:

- If time is running out, stop early or hand back what's already done.
- Just say "timeout". We got "interrupted by termination signal (SIGTERM)", which was confusing.
- The JSON counts didn't match. One place said 1 denial, another said 0.
- Use less context. One tiny edit used around 36,000 to 46,000 input tokens.

### 9. What did you like about Omega, and what would you improve?

Checkpoints were our favourite part. We killed the whole program in the middle of checking a fix, started it again, and Omega carried on from that same step. It didn't ask the agents again or redo any of Tirion's edits. We also left it alone for 6 hours and 2 minutes, and it finished 448 rounds of work without us touching it.

The hard part was any step that changes a file. If a step gets interrupted, it can run again, and we really didn't want the same edit made twice. So we ended up writing our own code to record each edit, and more code to check that a checkpoint was safe to resume from. Also, when an edit step failed, the saved checkpoint didn't list a next step, so we couldn't simply carry on from there.

What we'd love to see:

- A built-in way to say "only ever run this step once".
- A retry button for the step that failed.
- A built-in check that a checkpoint is safe to resume.
- A simple view of what was restored, what was reused and what actually ran again.

## Optional morning report

https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/blob/main/REPORT.md

## Evidence and scope

The six-hour qualification ran unattended for **6 h 2 min 5 s** on `63d0407`, completing **448** campaigns over **493,265,664** simulated refund histories. The video shows a separate hosted repair, `repair-Ygab0g`, using Omega with Gemini 3.1 Flash-Lite and Tirion. That repair passed independent local replay and still needs its own SonarQube verdict and human review.

[Verification notes](VERIFICATION.md) · [Hosted repair evidence](hosted-repair/report.md) · [Sponsor feedback evidence](TIRION_AND_OMEGA_FEEDBACK.md) · [File checksums](SHA256SUMS)
