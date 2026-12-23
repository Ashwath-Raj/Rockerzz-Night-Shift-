# Workbench interactions

These routes operate on the [browser fixture](../../src/data.ts). Its `EV-06` is the second posting of A. The [command-line demo](../../README.md#refund-replay) splits delivery and commit into separate events and reports that posting at index 8. Use the order, entitlement and effect to compare examples across these views.

Open an investigation at the first divergent event. Graph points, timeline controls and rows share a selection. Stepping pauses playback. A reduced witness preserves the selected event where possible. Evidence links lead to the underlying record. The inspector divider accepts pointer and keyboard input.

Use Ctrl+K or ⌘K for the command palette. Search the fixture by campaign, incident, trace, event, operation and revision. Arrows move the selection, Enter opens it and Escape returns focus. Browser history restores selected views through URL parameters.

Opening a dialog pauses replay. Left and right arrows on a plot point move between events. The slider accepts arrow keys, Home and End. The selected delivery and explanation appear beside the totals. On smaller screens **Inspect event** focuses the stacked inspector. **View repair** and the file evidence links carry the source query so **Open replay** restores the selection.

Verification separates the code comparison, local expectations and missing cloud verdict. Recovery links process generations to the saved checkpoint. Moth cites evidence. A proposal review is a local rehearsal. It grants no authority and makes no remote writes.

## Routes and control behavior

| Fragment | Action |
| --- | --- |
| `#overview?campaign=CP-019&filter=Waiting` | Select a campaign, sort by ID or filter by state. |
| `#execution?op=OP-04` | Inspect the rejected draft and follow its dashed edge to revision. Drag the canvas or focus it and use arrow keys. Zoom, fit and reset affect the viewport. The operation selector reaches all nodes at any scale. |
| `#incident?event=EV-06&tab=Effects` | Compare totals and the contract. Select Payload for JSON or Evidence for the operation and file links. Arrow keys on the separator adjust the log share between 49% and 70%. At 1050 px and below the inspector stacks. |
| `#incident?trace=reduced` | Inspect the five retained events. A removed selection falls back to the first divergence. Filtering narrows the log only. Playback continues along the full selected trace. |
| `#verification?file=1` | Compare the proposed regression test with the handler via the file list. Expand individual results and inspect the missing cloud identity. |
| `#recovery?checkpoint=4` | Select a checkpoint to compare generation, saved identifiers and outcome. |
| `#report` | Browse the published qualification report. |
| `#report?run=repair-…` | Follow the selected repair's handover items to their supporting records. |
| `#runs?run=repair-…` | Open the verified refund ledger to compare the original and repaired totals for the saved witness. The ledger requires a verified repair. |
| `#evolution` | Select a review preference, then cancel or confirm locally. Leaving the view clears the preference. There is no activation control. |

The palette returns at most 50 matching records. Refine the query to find an exact ID. The event log renders 25 records per page. Replays longer than eight events show a moving eight-event plot and a range control for the full trace. Playback replaces the current history entry. Manual choices add entries. Zoom, speed, panel width, file search text and open disclosures are local view state.

Append `?state=loading`, `?state=empty`, `?state=error`, `?state=denied` or `?state=stale` to a bare route to preview that state. These controls simulate presentation only. They do not implement permission enforcement or network retries.
