# Verification of the evidence milestone

The [baseline](IMPLEMENTATION_BASELINE.md) records the original main revision and its checks. Run the following from a fresh checkout of the implementation.

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm test
npm run spike:verify
npm run evidence
npm run platform:evidence -- index --public
npm run platform:evidence -- search simulated refund histories
git diff --check
```

Local execution on 23 December 2026 used Node.js 24.21.0. `npm test` passed 25 refund and 232 night tests, plus the standalone SonarQube receipt, run directory, divergence and Chromium checks. Chromium covered both themes at 320, 390, 1024 and 1440 pixels. The new browser flow rejects an incorrect token, searches the actual published archive and follows the cited report.

[Platform evidence tests](../tests/night/platform-evidence.test.mjs) passed the following cases.

- `platform evidence survives restart with revision, run and source references`
- `platform evidence preserves the current head after a failed atomic ingest`
- `platform evidence rejects interrupted and synthetic inputs outside a matching Git checkout`
- `platform evidence API fences cross-origin and unauthenticated requests`

## Saved sources used for runtime verification

| Source | Result |
| --- | --- |
| [Public qualification extract](../runs/qualification/qualification-GwFlah/README.md), `63d040775896c0d03a11699c0ae8b38454aaa537` | Reconciled 448 campaigns and 493,265,664 simulated histories. Indexed 451 nodes and 450 links. The summary cites `result.json` and campaign records cite exact lines in `events.jsonl`. |
| Private saved Gemini repair `repair-bJwyDf`, `8d54a5245db2924758a041814af9c77c31cc2d7f` | Imported the already closed, verified archive from the operator checkout. Searched evidence from both runs in one index. The repair replay cites `witness.json` and `verified.json`. The archive remains on the operator machine. |

The historical extract establishes results for its recorded revision. The local verification did not start another qualification or repair.
