# Frontend acceptance · 20 December 2026

**Scope** · This review covers the deterministic browser workbench. An illustrative replay can show why the developer should withhold review. It cannot qualify a run, prove recovery or establish a passing gate.

For the engine checks, see the [verification snapshot](../history/STATE.md#verification-snapshot) and [saved refund drill](../../runs/milestone/README.md). The browser suite checks the eight records in [the UI fixture](../../src/data.ts). Its event IDs are local to that example.

## Repeat the checks

Use the [README setup](../../README.md#explore-the-workbench). Run `npm test` to type-check, build and serve the production bundle on loopback, then drive Chromium with [Playwright](../../tests/workbench.mjs). The tests fail on browser exceptions, unexpected overflow, wrapped currency labels, failed workflow assertions or reported axe violations in the selected rulesets.

The local run used Node 24.21.0 and Google Chrome 159.0.8154.58 on Linux. The command was `CHROME_BIN=/usr/bin/google-chrome npm test`. It passed.

| Requirement | Evidence observed |
| --- | --- |
| All views fit | Seven routes at 1440, 1024, 390 and 320 CSS pixels in both themes. The suite checked document, panel and table width across 56 combinations. |
| Keyboard access | Both palette shortcuts opened search. Arrows and Enter selected an operation. Escape restored focus. The separator and graph accepted arrow keys. |
| Replay continuity | EV-06 displayed $6.00 against $3.00. The witness retained five of eight records. Pause, manual step, selection during play, reverse order and reload preserved the expected event. |
| Review boundaries | The evidence link opened the regression diff. File filtering, empty results and expandable checks worked. Readiness stayed held. Cancel and local confirmation left the release unchanged. |
| Recovery and handover | The operation inspector led to the restored checkpoint. Selecting the last record exposed the pending verdict. All six Moth sections contained a link. |
| Exceptional states | Loading, empty, error, denied, stale and missing-record previews rendered. These are component states. There is no authorization server. |
| Accessibility | Axe scanned the seven main views at 320 and 1440 px in both themes using the WCAG 2 A/AA, 2.1 A/AA and 2.2 AA tags. No violations were reported in 28 scans. The reduced-motion drawer had no entry animation. |

## Additional browser checks

These were separate exploratory checks against the development server.

- Captured before and after screenshots at all four widths. Screenshots are private, outside the repository and separate from `runs/`.
- Dragged the divider from 61% to 54%. Dragged and reset the graph. Synthesized a touch pan, cancellation, fit, drawer navigation, event selection and step at 390 px in Chrome.
- Interrupted a 180 ms modal entry with Escape and rapidly toggled the palette. No stale dialog remained. Checked persistence of the dark theme after a reload. A layout-shift observer recorded a small initial shift of about 0.0005 without recent input. Other observed shifts followed direct interactions. This was a local sample.
- Temporarily extended the browser fixture to 5,008 events with 72-character identifiers and a fractional timestamp with timezone. At 320 and 1440 px the log rendered at most 25 rows, the plot at most eight events and the range control reached the last page of eight rows. The source fixture remains unchanged.

## Critique and audit

Two independent read-only reviewers assessed the incident. The first applied Impeccable's design rubric. The second tested keyboard, pointer and responsive behavior and ran the source and rendered detectors. The scores below are design judgments.

### Independent design review

The pre-correction Nielsen assessment was **29/40**. Recognition scored 2/4. Visibility, real-world match, control, consistency, prevention, efficiency, minimalism, recovery and help each scored 3/4. The assessment was not rescored after fixes.

The first divergence is easy to locate. An engineer reviewing a handover could mistake the selected balances for the final totals. On a phone the delivery explanation was below the event log. Keyboard users had to cross several groups of eight choices to get to the inspector. The verification hold helped restore confidence by identifying exactly which evidence was missing.

| Finding | Priority | Change made and checked |
| --- | --- | --- |
| F1 · Selection context | P1 | Put the event ID, delivery name and explanation above the selected totals. Added a direct jump to the stacked inspector. |
| F2 · Spoken status | P1 | A live region exposes the event name, position and both balances on manual selection, pause and completion. Verified DOM content only. |
| F3 · Review round trip | P2 | Carry the source query through verification. The browser test returns to reduced EV-04. |
| F4 · Repeated Tab stops | P2 | Use one focused point with arrow navigation and a single range input. The event table remains keyboard selectable. |
| F5 · Phone targets | P2 | Enlarge playback, trace selection and slider controls to 44 px on mobile. |
| F6 · Search recovery | P2 | Show an example ID and a clear action that refocuses search. |
| F7 · Repeated report link | P3 | Keep a single Moth link with the handover description in navigation. |
| F8 · Search during playback | P1 | Pause on opening a dialog. Prevent Enter from also activating the previous play control. Assert that EV-03 stays selected past the next tick. |
| F9 · Focus during replay | P2 | Preserve the inspector across events and scope copy feedback to its event. Assert that Effects keeps focus while playback advances. |

### Technical audit

**Implementation integrity passes for a preview.** The strongest cue is the vertical gap at the duplicate post. Both balances, the event ID and the payload describe the same selection. A reviewer can reach the missing gate from the incident in one action. The main remaining usability cost is the distance from a node to its inspector on narrow screens.

| Dimension | Score out of 4 | Finding |
| --- | ---: | --- |
| Accessibility | 3 | Fixed timestamp and search names. Compact controls still need physical-device and screen-reader checks. |
| Performance | 3 | The log and plot bound rendered items. Searching and filtering still traverse the in-memory fixture. |
| Theming | 4 | Both themes share tokens, stroke styles and textual status labels. |
| Responsive design | 3 | Amounts fit side by side at 320 px. The narrow graph needs panning or the operation selector for detail. |
| Implementation integrity | 3 | Direct evidence navigation and the review hold work. Graph positions remain specific to the nine example nodes. |
| **Total** | **16 / 20** | **Good for the fixture scope** |

**Corrections made.** Early screenshots exposed hidden candidate amounts, off-screen graph selection and colliding time labels. The mobile table now pairs time with its event, the graph brings the selected node into view, and only the selected time is labelled below the narrow plot. The stress pass exposed unbroken IDs in the report and overview. Wrapping is restricted to content that needs it. The chart closes each filled step path against its baseline even when the window begins after a refund. Impeccable prompted larger navigation labels, a simpler row treatment and a vector Moth mark. A second pass caught the currency wrapping regression. The final incident detector runs at 390 and 1440 px reported no findings.

**Open checks.** A real integration needs a validated evidence contract, paging outside the browser, dynamic graph layout, authenticated permissions and independently verified analysis identities. Check large text, physical touch targets, real assistive technology, Safari and Firefox before claiming production accessibility. The Chrome results do not establish WCAG conformance or sustained performance.

## Design tooling

The coding host reported Codex. All 18 requested skill entries were installed as project copies under `.agents/skills/`. A forced Codex app-server skills refresh returned the requested skills enabled at project paths. [The skill lock](../../skills-lock.json) records the sources, revisions and hashes. The copies and private review artifacts stay outside Git.

- Impeccable supplies direction, shape, critique, audit and polish in one skill. Its repository uses Apache-2.0.
- Emil Kowalski's MIT collection supplies `emil-design-eng`, `animate`, `choreograph`, `review-animations`, `improve-animations`, `find-animation-opportunities`, `remove-animations`, `animation-performance`, `ui-research`, `prototype`, `break-ui`, `fix-layout-shift`, `interrupt-ui` and `learn-taste`.
- Taste's `design-taste-frontend` and Vercel's `web-design-guidelines` and `vercel-react-best-practices` use MIT terms. Bundled assets can carry separate licenses. The app loads Geist locally through Fontsource and uses Lucide icons.

No requested skill failed installation. Impeccable reported a setup advisory. The optional concept generator stopped at its usage-data question. No consent was supplied. The workbench uses the written design brief and plain CSS motion. No animation engine or design-skill runtime ships with the app.
