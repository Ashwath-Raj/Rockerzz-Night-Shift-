# Tirion and Omega feedback

Final copy for the two required Feedback fields in the [WeMakeDevs submission form](https://www.wemakedevs.org/hackathons/nightshift/submit).

## Tirion

Tirion was reliable with a hosted model. With Gemini 3.1 Flash-Lite it wrote the refund fix and a regression test on the first try, in about 29 and 4 seconds. Earlier, SonarQube failed our PR #1 with three security issues. Tirion wrote the URL validation helper used in the fix, and the gate then passed with zero new issues. Today it also fixed a SonarQube finding on main (PR #37) on the first try.

It struggled with a small local model (Gemma 4 on a laptop CPU). On 22 December, 9 of 12 attempts at a one-line fix hit our 210-second limit. In several, Tirion had already changed the file, then a tool call was denied and it kept going until time ran out.

Improvements: (1) finish early or return the partial edit when time runs out; (2) report "timeout" instead of "interrupted by termination signal (SIGTERM)"; (3) make the JSON counters agree, because we saw `tools.denials: 1` with `permissions.denied: 0`; (4) use less context, as one small edit used 36,000 to 46,000 input tokens.

## Omega

Checkpoints were the best part. We killed the whole program during verification, and Omega resumed at that step without repeating an agent call or a Tirion edit. It also ran 448 campaigns over 6 hours 2 minutes unattended.

The hard part was steps that change files. An interrupted step can run again, so we built our own intent and receipt files to avoid repeating an edit, and our own code to validate a checkpoint before resuming. When an edit step failed, the failed checkpoint listed no next step.

Improvements: (1) built-in run-once protection for tools with side effects; (2) a retry option from the failed step; (3) a built-in checkpoint validator; (4) a view showing which steps were restored, reused and newly run.

The hosted timings come from `repair-Ygab0g` on main `6851895`. The timeout counts and the full stop come from six local repair runs on 22 December, whose raw logs stay private. The unattended run is [`qualification-GwFlah`](qualification-GwFlah/README.md). [Hosted repair evidence](hosted-repair/report.md) · [PR #1](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/pull/1) · [PR #37](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/pull/37)
