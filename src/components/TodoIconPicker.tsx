import { useEffect, useRef } from 'react'

type TodoIconPickerProps = {
  todoTitle: string
  selectedSlot: number | null
  onSelect: (slot: number) => void
  onClose: () => void
}

const slots = [1, 2, 3, 4, 5, 6]

export function TodoIconPicker({ todoTitle, selectedSlot, onSelect, onClose }: TodoIconPickerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (!dialogRef.current?.open) dialogRef.current?.showModal()
  }, [])

  return (
    <dialog
      aria-labelledby="todo-icon-picker-heading"
      className="todo-icon-picker m-auto w-[min(27rem,calc(100vw-1.5rem))] rounded-xl border border-line bg-paper p-5 text-ink shadow-[0_20px_60px_rgb(48_38_40_/_0.22)] sm:p-6"
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close() }}
      onClose={onClose}
      ref={dialogRef}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold" id="todo-icon-picker-heading">Todo 아이콘 선택</h2>
          <p className="mt-1 truncate text-sm text-muted">{todoTitle}</p>
        </div>
        <button aria-label="닫기" className="rounded-md px-2 text-2xl leading-none hover:bg-accent-soft" onClick={() => dialogRef.current?.close()} type="button">×</button>
      </div>
      <p className="mt-4 text-xs leading-5 text-muted">아이콘 이미지는 나중에 넣을 수 있도록 자리를 먼저 준비했어요. 선택한 칸은 이 브라우저에 저장됩니다.</p>
      <div className="mt-4 grid grid-cols-3 gap-3" role="group" aria-label="아이콘 칸 선택">
        {slots.map((slot) => (
          <button
            aria-label={`아이콘 칸 ${slot}`}
            aria-pressed={selectedSlot === slot}
            className={`palette-hover flex flex-col items-center gap-2 rounded-lg border p-3 text-xs font-semibold ${selectedSlot === slot ? 'border-accent bg-accent-soft text-ink' : 'border-line bg-surface text-muted hover:border-accent'}`}
            key={slot}
            onClick={() => { onSelect(slot); dialogRef.current?.close() }}
            type="button"
          >
            <span aria-hidden="true" className="flex size-12 items-center justify-center rounded-md border-2 border-dashed border-current text-xl">+</span>
            칸 {slot}
          </button>
        ))}
      </div>
    </dialog>
  )
}
