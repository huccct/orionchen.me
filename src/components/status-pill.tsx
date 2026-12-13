import type { Work } from '@/content/schemas'

export type StatusPillKind = Work['status'] | Work['type']

export function StatusPill({ kind, label = kind }: { kind: StatusPillKind; label?: string }) {
  return (
    <span className="work-attribute" data-kind={kind}>
      {label}
    </span>
  )
}
