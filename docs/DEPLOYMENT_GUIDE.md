# Run the workbench locally

Use Node.js 24.21.0 and Git. The archive-only path needs neither a model nor a payment account. Run from the checkout root on Windows, macOS or Linux.

```sh
npm ci --ignore-scripts
npm run platform:evidence -- index --public
npm run build
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Add the generated value as `PROOFSHIFT_PLATFORM_TOKEN` in the existing root `.env.local`. If that file is absent, create it from [the template](../.env.example). Keep it on your machine. Then start the local server.

```sh
npm run platform:preview
```

Open [Evidence search](http://127.0.0.1:4173/#evidence-search), enter the token, and search for `simulated refund histories`. The result links to the published report and identifies the archived run and source revision. Use [the operator runbook](OPERATIONS_RUNBOOK.md) to import additional evidence. Full Windows qualification follows [the WSL2 guide](WINDOWS_WSL2_REPRODUCTION.md); the archived search needs only Node and Git.

This procedure verifies a local workbench. Production hosting and externally shared evidence require a separate deployment and identity boundary.
