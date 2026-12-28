import { useTodos } from '../features/todos/todoContext'

type PlannerCheckboxProps = {
  checked: boolean
  id: string
  label: string
  onChange: () => void
  isTodoToggle?: boolean
  size?: 'small' | 'regular'
  todoId: string
}

export function PlannerCheckbox({ checked, id, label, onChange, isTodoToggle = false, size = 'regular', todoId }: PlannerCheckboxProps) {
  const { todos } = useTodos()
  const isTodoCompleted = todos.some((todo) => todo.id === todoId && todo.isCompleted)
  const displayedChecked = isTodoToggle ? checked : isTodoCompleted || checked
  const isDisabled = isTodoCompleted && !isTodoToggle

  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center rounded-md text-ink focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent ${size === 'small' ? 'size-9' : 'size-11'}`}>
      <input
        aria-label={label}
        checked={displayedChecked}
        className="absolute inset-0 z-10 size-full cursor-pointer opacity-0 disabled:cursor-default"
        disabled={isDisabled}
        id={id}
        onChange={onChange}
        type="checkbox"
      />
      {displayedChecked ? (
        <svg aria-hidden="true" className="size-[34px]" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" viewBox="0 0 24 24">
          <path d="M4.5 12.5 9.5 17.5 19.5 7" />
        </svg>
      ) : (
        <span aria-hidden="true" className="size-5 rounded-[3px] border-[2.5px] border-button-outline" />
      )}
    </span>
  )
}
