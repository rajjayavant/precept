const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('')

/** Initials in a small circle. Decorative: the name is always next to it. */
export function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border bg-surface-3 text-[11px] font-semibold text-fg-2">
      {initials(name)}
    </span>
  )
}
