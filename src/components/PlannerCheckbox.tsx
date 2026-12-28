import type { CompletionMark } from '../features/todos/todoData'

type PlannerCheckboxProps = {
  checked: boolean
  id: string
  label: string
  mark?: CompletionMark
  onChange: () => void
  size?: 'tiny' | 'small' | 'regular'
}

export function PlannerCheckbox({ checked, id, label, mark, onChange, size = 'regular' }: PlannerCheckboxProps) {
  const displayedMark = mark ?? (checked ? 'check' : 'none')
  const tiny = size === 'tiny'

  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center text-ink focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent ${tiny ? 'size-6' : size === 'small' ? 'size-9' : 'size-11'}`}>
      <input
        aria-label={label}
        checked={displayedMark === 'check'}
        className="absolute inset-0 z-10 size-full cursor-pointer opacity-0"
        id={id}
        onChange={onChange}
        type="checkbox"
      />
      {displayedMark === 'check' ? (
        <svg aria-hidden="true" className={tiny ? 'size-5' : 'size-[34px]'} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" viewBox="0 0 24 24">
          <path d="M4.5 12.5 9.5 17.5 19.5 7" />
        </svg>
      ) : displayedMark === 'cross' ? (
        <svg aria-hidden="true" className={tiny ? 'size-5' : 'size-[34px]'} fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="4" viewBox="0 0 24 24">
          <path d="M6 6 18 18M18 6 6 18" />
        </svg>
      ) : (
        <span aria-hidden="true" className={`${tiny ? 'size-4' : 'size-6'} rounded-[2px] border border-dashed border-line`} />
      )}
    </span>
  )
}
