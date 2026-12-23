# Tirion and Omega feedback

Final copy for the two required Feedback fields in the [WeMakeDevs submission form](https://www.wemakedevs.org/hackathons/nightshift/submit).

## Tirion

With a good hosted model, Tirion was great. We used Gemini 3.1 Flash-Lite, and it wrote our refund fix and the test for it on the first try. The fix took about 29 seconds and the test about 4. It also helped when SonarQube failed our first pull request with three security issues: Tirion wrote the URL check we used in the fix, and the next scan came back clean. Later SonarQube found one more issue, and Tirion got that right first time too.

It was a different story with a small local model. We tried Gemma 4 on a laptop CPU, and 9 out of 12 attempts at a one-line fix ran past our 210-second limit. The frustrating part was that Tirion had sometimes already made the change. Then a tool call got denied, and it kept going until time ran out.

A few things would have helped us:

- If time is running out, stop early or hand back what's already done.
- Just say "timeout". We got "interrupted by termination signal (SIGTERM)", which was confusing.
- The JSON counts didn't match. One place said 1 denial, another said 0.
- Use less context. One tiny edit used around 36,000 to 46,000 input tokens.

## Omega

Checkpoints were our favourite part. We killed the whole program in the middle of checking a fix, started it again, and Omega carried on from that same step. It didn't ask the agents again or redo any of Tirion's edits. We also left it alone for 6 hours and 2 minutes, and it finished 448 rounds of work without us touching it.

The hard part was any step that changes a file. If a step gets interrupted, it can run again, and we really didn't want the same edit made twice. So we ended up writing our own code to record each edit, and more code to check that a checkpoint was safe to resume from. Also, when an edit step failed, the saved checkpoint didn't list a next step, so we couldn't simply carry on from there.

What we'd love to see:

- A built-in way to say "only ever run this step once".
- A retry button for the step that failed.
- A built-in check that a checkpoint is safe to resume.
- A simple view of what was restored, what was reused and what actually ran again.

The hosted timings come from `repair-Ygab0g` on main `6851895`. The timeout counts and the full stop come from six local repair runs on 22 December, whose raw logs stay private. The unattended run is [`qualification-GwFlah`](qualification-GwFlah/README.md). [Hosted repair evidence](hosted-repair/report.md) · [PR #1](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/pull/1) · [PR #37](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/pull/37)
