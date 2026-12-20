export const shift = {
  id: 'SH-024',
  release: 'v0.4.2',
  repository: 'refund-service',
  branch: 'main',
  base: 'ee82c4a',
  candidate: 'a79bc13',
  incident: 'INC-014',
  title: 'Duplicate refund on redelivery',
  trace: 'TR-0482',
  campaign: 'CP-018',
  contract: 'Each refund entitlement must post exactly once, even if the delivery ID changes.',
  budget: 24,
  consumed: 8,
  date: '20 Dec 2026',
  checkpoint: 'CK-006',
}

export type EventKind = 'Input' | 'Ledger' | 'Transport' | 'Divergence'
export interface LedgerEvent {
  id: string
  time: string
  label: string
  kind: EventKind
  payload: Record<string, string | number>
  original: number
  candidate: number
  note: string
  required: boolean
}

function entry(
  id: string,
  time: string,
  label: string,
  kind: EventKind,
  original: number,
  candidate: number,
  payload: LedgerEvent['payload'],
  note: string,
  required = true,
): LedgerEvent {
  return { id, time, label, kind, original, candidate, payload, note, required }
}

export const events = [
  entry(
    'EV-01',
    '02:14:30',
    'Payment captured',
    'Input',
    0,
    0,
    { capture_cents: 1000 },
    'The payment establishes the refund limit.',
  ),
  entry(
    'EV-02',
    '02:14:31',
    'Refund requested',
    'Input',
    0,
    0,
    { entitlement: 'A', amount_cents: 300 },
    'Refund A is authorized for this order.',
  ),
  entry(
    'EV-03',
    '02:14:32',
    'Refund posted',
    'Ledger',
    300,
    300,
    { entitlement: 'A', delivery_id: 'del_001' },
    'Both ledgers record the first refund for A.',
  ),
  entry(
    'EV-04',
    '02:14:33',
    'Acknowledgement lost',
    'Transport',
    300,
    300,
    { delivery_id: 'del_001', ack: 'lost' },
    'The ledger committed before the worker lost the acknowledgement.',
  ),
  entry(
    'EV-05',
    '02:14:34',
    'Worker restarted',
    'Transport',
    300,
    300,
    { generation: 2 },
    'The service restarts with its committed ledger intact. Redelivery is also possible without a restart.',
    false,
  ),
  entry(
    'EV-06',
    '02:14:35',
    'Refund redelivered',
    'Divergence',
    600,
    300,
    { entitlement: 'A', delivery_id: 'del_002', amount_cents: 300 },
    'The original posts A again. The candidate recognizes the entitlement and skips the duplicate.',
  ),
  entry(
    'EV-07',
    '02:14:36',
    'Second refund requested',
    'Input',
    600,
    300,
    { entitlement: 'B', amount_cents: 200 },
    'Refund B is a separate entitlement on the same order.',
    false,
  ),
  entry(
    'EV-08',
    '02:14:37',
    'Second refund posted',
    'Ledger',
    800,
    500,
    { entitlement: 'B', delivery_id: 'del_003', amount_cents: 200 },
    'Both versions post B. The original total still includes an extra 300 cents.',
    false,
  ),
]

export const firstDifference = events.find((event) => event.original !== event.candidate)!
export const witness = events.filter((event) => event.required)
export const money = (cents: number) => '$' + (cents / 100).toFixed(2)
export const order = 'ord_1042'

export type Status = 'Completed' | 'Running' | 'Waiting' | 'Failed' | 'Held' | 'Skipped'
export interface Operation {
  id: string
  title: string
  role: string
  status: Status
  start: string
  seconds: number | null
  input: string
  output: string
  next: string[]
  reason: string
}

export const operations: Operation[] = [
  {
    id: 'OP-01',
    title: 'Plan campaign',
    role: 'Cartographer',
    status: 'Completed',
    start: '02:12:00',
    seconds: 18,
    input: shift.base,
    output: shift.campaign,
    next: ['OP-02'],
    reason: 'Explore entitlement identity across retries.',
  },
  {
    id: 'OP-02',
    title: 'Replay events',
    role: 'Investigator',
    status: 'Completed',
    start: '02:14:30',
    seconds: 7,
    input: shift.campaign,
    output: shift.trace,
    next: ['OP-03'],
    reason: 'Redelivery exposes a second post for A.',
  },
  {
    id: 'OP-03',
    title: 'Reduce witness',
    role: 'Investigator',
    status: 'Completed',
    start: '02:14:38',
    seconds: 4,
    input: shift.trace,
    output: 'W-014',
    next: ['OP-04'],
    reason: 'Keep the five events needed to reproduce the divergence.',
  },
  {
    id: 'OP-04',
    title: 'Inspect draft',
    role: 'Verifier',
    status: 'Failed',
    start: '02:14:45',
    seconds: 3,
    input: 'draft-1',
    output: 'Rejected',
    next: ['OP-05'],
    reason:
      'The deliberately incorrect draft suppresses every refund after A, including valid refund B.',
  },
  {
    id: 'OP-05',
    title: 'Revise draft',
    role: 'Repair',
    status: 'Completed',
    start: '02:14:50',
    seconds: 19,
    input: 'W-014',
    output: shift.candidate,
    next: ['OP-06', 'OP-07', 'OP-08'],
    reason: 'The example revision scopes deduplication to the order and entitlement.',
  },
  {
    id: 'OP-06',
    title: 'Compare ledgers',
    role: 'Verifier',
    status: 'Running',
    start: '02:15:10',
    seconds: null,
    input: shift.candidate,
    output: 'Pending',
    next: ['OP-09'],
    reason: 'A local comparison resumes after the simulated interruption.',
  },
  {
    id: 'OP-07',
    title: 'Cloud analysis',
    role: 'Verifier',
    status: 'Waiting',
    start: '02:15:20',
    seconds: null,
    input: shift.candidate,
    output: 'Unavailable',
    next: ['OP-09'],
    reason: 'No SonarQube Cloud analysis is connected.',
  },
  {
    id: 'OP-08',
    title: 'Optional mutation',
    role: 'Investigator',
    status: 'Skipped',
    start: '02:15:20',
    seconds: 0,
    input: shift.campaign,
    output: 'Excluded',
    next: [],
    reason: 'This example covers observed redelivery only.',
  },
  {
    id: 'OP-09',
    title: 'Review readiness',
    role: 'Controller',
    status: 'Held',
    start: '02:15:21',
    seconds: null,
    input: shift.candidate,
    output: 'Held',
    next: [],
    reason: 'Review requires independent checks and a matching cloud verdict.',
  },
]

export const files = [
  {
    path: 'src/refunds.ts',
    lines: [
      ' export function refund(event: Refund) {',
      '-  const key = event.deliveryId',
      '+  const key = JSON.stringify([',
      '+    event.orderId, event.entitlementId',
      '+  ])',
      '   ledger.postOnce(key, event.amount)',
      ' }',
    ],
  },
  {
    path: 'tests/refunds.test.ts',
    lines: [
      '+it("preserves distinct partial refunds", () => {',
      '+  replay([refundA, retryA, refundB])',
      '+  expect(ledger.total()).toBe(500)',
      '+  expect(ledger.count("A")).toBe(1)',
      '+  expect(ledger.count("B")).toBe(1)',
      '+})',
    ],
  },
]

export const recovery = [
  {
    time: '02:15:09',
    title: 'Checkpoint saved',
    generation: 1,
    record: shift.checkpoint,
    detail: 'The witness and candidate are durable. Completed operation receipts are saved.',
  },
  {
    time: '02:15:11',
    title: 'Worker interrupted',
    generation: 1,
    record: 'OP-06',
    detail: 'The comparison was in flight. No completed verdict was recorded.',
  },
  {
    time: '02:15:18',
    title: 'Checkpoint restored',
    generation: 2,
    record: shift.checkpoint,
    detail: 'The new process restores the same case and checks the saved candidate identity.',
  },
  {
    time: '02:15:19',
    title: 'External state reconciled',
    generation: 2,
    record: 'OP-07',
    detail:
      'No external scan receipt exists. Cloud analysis stays waiting. No remote write was attempted.',
  },
  {
    time: '02:15:20',
    title: 'Comparison resumed',
    generation: 2,
    record: 'OP-06',
    detail:
      'The unfinished comparison resumes. Further progress and end-to-end recovery remain unproven.',
  },
]

export const checks = [
  ['Original replay', 'Diverged', 'The simulated ledger posts 800 cents across A, A and B.'],
  ['Reduced witness', 'Diverged', 'The five retained events isolate the extra 300-cent effect.'],
  ['Negative control', 'Rejected', 'An order-wide deduplication key would drop valid refund B.'],
  ['Candidate replay', 'Illustrative', 'The example ends at 500 cents. No code was executed.'],
  ['Independent oracle', 'Pending', shift.contract],
  [
    'Regression tests',
    'Not run',
    'The proposed test covers A, a redelivery of A, and B. No test runner is connected.',
  ],
  [
    'SonarQube Cloud',
    'Unavailable',
    'Analysis ID, analyzed revision and quality gate are unavailable. The candidate remains held.',
  ],
] as const

export const proposal = {
  id: 'PROP-003',
  parent: shift.release,
  candidate: 'ack-first-v1',
  title: 'Test lost acknowledgements earlier',
  diff: ['- priority: [normal, delayed, lost_ack]', '+ priority: [lost_ack, normal, delayed]'],
  reason:
    'The duplicate occurs when a committed refund is retried. Testing this path earlier could shorten time to discovery.',
}

export const campaigns = [
  { id: shift.campaign, name: 'Refund redelivery', status: 'Running', owner: 'Investigator' },
  { id: 'CP-019', name: 'Delayed acknowledgement', status: 'Waiting', owner: 'Cartographer' },
  { id: 'CP-020', name: 'Partial refund ordering', status: 'Waiting', owner: 'Cartographer' },
] as const
