# Unsent draft · NIGHT SHIFT eligibility clarification

**PENDING HUMAN ACTION.** This message has not been sent. Team members must separately confirm both individual registrations, one-team membership, rights to the work and creation dates. Save a written organizer response before claiming eligibility.

## Draft for the organizers

Hello NIGHT SHIFT team,

We are Ashwath Raj and Udbhav Sai Karthik Metla, Team Rockerzzz. We would like your guidance on whether our [ProofShift project](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-) satisfies the [Tirion build requirement](https://www.wemakedevs.org/hackathons/nightshift/rules) and the main-tool guidance in the [FAQ](https://www.wemakedevs.org/hackathons/nightshift).

ProofShift investigates duplicate refunds in a simulated ledger. Tirion wrote the sample worker and the defective key in sessions `sess_2ca1eed970257a98` and `sess_e447c799a04b9a15`. Our [build record](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/blob/0b09adc26428e966923d28a0dad539d1d37df947/runs/milestone/tirion-build.json) also shows a cancelled session. We give that session no credit for the independent oracle. Tirion helped with a comparison helper and gate decision logic.

At runtime we use Omega to orchestrate the Cartographer and Investigator, the search, constrained repair and independent verification tools. Omega saves checkpoints and a tool journal. In a short [recorded drill](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/tree/0b09adc26428e966923d28a0dad539d1d37df947/runs/milestone), Tirion generated the repair and regression in sessions `sess_200e27046cd4998a` and `sess_b9928f5baa372d00`. The worker was terminated during verification and resumed from a checkpoint. We distinguish those runtime edits from development work.

Codex and Claude Code contributed substantially to development, including most of the runner, Workbench, tests and documentation. Codex helped with the simulator, independent oracle, integration and the subsequent local evidence-hardening changes. Claude Code helped with implementation and tests across the teammate roadmap. Representative commits include the [Omega workflow](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/commit/c15155d57e3db20f8a938a3d2b8d3dd337fbff1c), [replay and audit](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/commit/7a632918942bc8ba2bb7778ffa7a591161942060) and [repair with Tirion regression](https://github.com/Ashwath-Raj/Rockerzz-Night-Shift-/commit/1d90d6b5cc95c5d5ca1c02e73e3136828e8f9ee6). These commits contain mixed contributions.

Does that documented division of work meet your requirement for Tirion to be the main development tool? How do you treat runtime edits separately from build sessions? What further evidence, if any, would you need to assess eligibility?

Thank you,
Team Rockerzzz
