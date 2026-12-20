import { useLayoutEffect, useRef, type ReactNode } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  CirclePause,
  CircleX,
  Clock3,
  SkipForward,
  X,
} from 'lucide-react'
import type { Status } from './data'

export function StatusText({ status }: { status: Status }) {
  const Icon = {
    Completed: CheckCircle2,
    Running: CircleDashed,
    Held: CirclePause,
    Failed: CircleX,
    Waiting: Clock3,
    Skipped: SkipForward,
  }[status]
  return (
    <span className={'status ' + status.toLowerCase()}>
      <Icon size={15} />
      {status}
    </span>
  )
}

export function Title({
  children,
  action,
  subtitle,
}: {
  children: ReactNode
  action?: ReactNode
  subtitle?: ReactNode
}) {
  return (
    <header className="title">
      <div>
        <h1>{children}</h1>
        {subtitle && <div className="meta">{subtitle}</div>}
      </div>
      {action}
    </header>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty" role="status">
      {children}
    </div>
  )
}

export function Modal({
  children,
  close,
  label,
  drawer = false,
}: {
  children: ReactNode
  close: () => void
  label: string
  drawer?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    el.showModal()
    el.querySelector('input')?.focus()
    return () => el.close()
  }, [])
  return (
    <dialog
      className={drawer ? 'drawer' : ''}
      ref={ref}
      aria-label={label}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="dialog-body">
        <button aria-label="Close" className="icon close" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  )
}

export function DataState({ state }: { state: string }) {
  const message: Record<string, string> = {
    loading: 'Loading shift evidence…',
    error: 'Unable to read the shift snapshot.',
    empty: 'This shift has no recorded events.',
    denied: 'You do not have permission to view this shift.',
    unknown: 'This record could not be found.',
  }
  return (
    <Empty>
      <AlertTriangle />
      <h2>{message[state] || message.unknown}</h2>
      <a className="btn" href="#incident">
        Open demo incident
      </a>
    </Empty>
  )
}
