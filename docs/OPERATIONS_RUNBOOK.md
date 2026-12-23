# Operate the local evidence index

1. [Start the workbench](DEPLOYMENT_GUIDE.md) with the dedicated operator token.
2. [Import saved evidence](INTEGRATION_GUIDE.md) from the project root.
3. Search with the run or revision filter when checking a particular outcome.
4. Follow the result back to the handover or public report. Use the relative source citation to inspect the corresponding file or line. A citation can describe an observed gate or event; read its scope before treating it as proof of release eligibility.

| Symptom | Check |
| --- | --- |
| Access is not configured | Set `PROOFSHIFT_PLATFORM_TOKEN` in root `.env.local` and restart `npm run platform:preview`. |
| Access denied | Open the loopback URL and enter the token belonging to that checkout. |
| Local evidence index unavailable | Check that the files are private and readable and the SQLite version matches the application schema. |
| Import held | Check the archive is closed, its receipts pass verification, the revision is present locally, and the directory permissions allow private indexing. |
| Empty search | Check the run and revision filters or try one exact term. Pending, failed and interrupted archives remain available through the existing Run Evidence view when present. |

The index is derived from archived files. To rebuild it, stop the local server and move the evidence database and any SQLite sidecars together to a private backup folder. Repeat the import commands for the archives you want included. The separate local evolution store is managed by [its own runbook](LOCAL_EVOLUTION.md).
