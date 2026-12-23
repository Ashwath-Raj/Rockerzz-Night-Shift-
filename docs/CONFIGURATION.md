# Configuration

Use one private file per checkout, **`.env.local` at the repository root**. Copy the public template on first setup.

```sh
cp -n .env.example .env.local
chmod 600 .env.local
```

Run these commands in Ubuntu for live repair or qualification. Open the file locally and fill only what you need. For a hosted repair, set `GEMINI_API_KEY` to your Google AI Studio value. If another tool labels your key `GOOGLE_AI_API_KEY`, enter its value under `GEMINI_API_KEY` here. If you already have a root `.env` from another setup, transfer the needed entries into `.env.local` without replacing existing values. Keep credentials out of Git, video and shared logs.

| Setting | Used by | Default or purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | `npm run cloud` | Required for fresh hosted decisions and edits. Use your own Google AI Studio key. |
| `SONAR_TOKEN` | SonarQube reads | Optional. Public reads work subject to access and quotas. |
| `GITHUB_TOKEN` | GitHub reads | Optional. Public reads work subject to access and quotas. |
| `TIRION_BIN` | Repairs and release checks | Defaults to `.proofshift/bin/tirion`. The team qualification helpers verify the pinned binary. |
| `PROOFSHIFT_PLATFORM_TOKEN` | Optional local evidence, review history and payment audit | Dedicated loopback operator token loaded by `npm run platform:preview`. [Setup](DEPLOYMENT_GUIDE.md) |
| `PROOFSHIFT_CONTROL_TOKEN` | Optional local release and stop actions | Use a different token from the read token. Keep it in the same private root `.env.local`. |
| `STRIPE_SANDBOX_KEY` | Optional Stripe reconciliation | Sandbox-only read credential. [Setup](STRIPE_SANDBOX.md) |
| `STRIPE_SANDBOX_WEBHOOK_SECRET` | Optional local Stripe listener | The sandbox endpoint's signing secret. [Setup](STRIPE_SANDBOX.md) |
| `PROOFSHIFT_AC_PATH` | Local qualification | Native AC sensor or the live Windows or Lima bridge. `bash scripts/team.sh power` fills the value if missing and checks its readings. |
| `GIT_BIN` | Release and review | Defaults to `/usr/bin/git`. |
| `CHROME_BIN` | Browser tests | Optional shell override for Playwright's installed Chromium. |
| `SPIKE_MODEL` | Legacy sponsor spikes | Optional shell override. The qualification profile pins its own model. |

The `cloud`, `night`, `repair`, `review`, `handover` and `spike:sonar` npm scripts read `.env.local`. Exported values override the file. The recording guide also supports hidden terminal entry for a one-off key. Pass the same file explicitly if you invoke a Node entry point directly and need private configuration, as shown in [the operator guide](TEAM_RUN.md).

The browser build skips dotenv loading. The workbench, public evidence check, deterministic replay and keyless rehearsal run without service keys. Each host or VM keeps its own private file. Team members should share the template and runbooks.
