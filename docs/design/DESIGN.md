# ProofShift visual language

## Reading a ledger
The first view pairs the ledger's stepped totals with a selected delivery and its payload. Put the divergent amounts on the same scale. A solid rust line, a dashed green line, point shapes, explicit names and a hatched gap identify the business effects. The chart reads the [workbench fixture](../../src/data.ts). At `EV-06` it shows 600 and 300 cents. The final balances are 800 and 500 cents, so keep the selected event visible beside the amounts. The surrounding work area uses quiet paper surfaces, persistent navigation, thin rules and one strong action.

## Tokens
Use Geist Variable for its compact letterforms and tabular figures. Use the system monospace for revisions, clock times, diffs and data. The title is 28 px, section heads 16 px, text 14 px and technical labels 12–13 px. Space follows 4, 8, 12, 16, 24 and 32 px steps. Corners are 6 px on controls and 10 px around related work areas. The primary action uses ink on light surfaces and paper on dark surfaces.

Use warm porcelain and graphite for the two themes. Fired clay marks navigation, original effects and selection. Pine marks the candidate, red marks a violation, ochre signals a wait. Status always has words. Theme preference is local. See the CSS custom properties for the authoritative values.

Keep the event key visible when the inspector moves below the log. At smaller widths, use a drawer for navigation, stack related values, and scroll only intrinsic data like wide source lines or the graph. Keep graph zoom independent of text zoom.

## Theme reference

| Purpose | Light | Dark |
| --- | --- | --- |
| Workspace | `#fcfcfb` | `#191a19` |
| Evidence surface | `#ffffff` | `#232422` |
| Primary ink | `#20221f` | `#f7f6f1` |
| Clay stroke | `#c25526` | `#e98755` |
| Clay text | `#a44018` | `#ffab80` |
| Candidate | `#187560` | `#65c7ad` |

[Shared CSS](../../src/style.css) defines type, spacing, theme and timing tokens. The 20 px gap separates work areas on desktop. At 740 px and below the gap contracts to 14 px and titles to 23 px. Compact navigation labels and timecodes have an 11 px floor. The Moth symbol identifies the handover. It has no live status meaning.
