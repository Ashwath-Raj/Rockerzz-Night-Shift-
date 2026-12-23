# Motion

Short color changes use 120 ms. A modal enters once over 180 ms with a decelerating curve (0.23, 1, 0.32, 1). The panel and its contents move together. Native dismissal, navigation, keyboard selection and direct manipulation respond immediately. Pointer hover styles apply to hover-capable devices.

Replay advances only when requested. The selected event is authoritative for the marker, amounts, table and inspector. Pause, step, select or leave the view to stop. Keep progress legible when stationary. Expose a non-animated equivalent of every status. Reduced motion removes decorative transitions and retains user-controlled playback.

An event stays selected for 1,250 ms at 1×. Available rates are 0.5×, 1×, 1.5× and 2×. This reading cadence controls only the [browser fixture](../../src/data.ts). Changing speed leaves the [engine schedule](ARCHITECTURE.md#local-refund-replay), virtual event indexes and recorded timestamps unchanged. The play button restarts at the first event when the last event is selected. A pending timer is cleared on selection change or unmount.

Graph dragging and the inspector divider track the pointer directly. The modal moves 5 px while entering. Escape dismisses it immediately, even during entry. Recovery records and verdicts change on selection without staging a background process. No pulsing indicators or automatic timeline scrolling are used.
