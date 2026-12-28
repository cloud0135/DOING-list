import { useEffect, useRef } from 'react'
import { TodoCategoryIcon } from './TodoCategoryIcon'

const todoIconOptions = ['공부', '작업', '운동', '여행', '외출', '학교', '과제', '회사', '별', '하트', '파일함'] as const

type TodoIconPickerProps = {
  selectedSlot: number | null
  onSelect: (slot: number) => void
  onClose: () => void
}

export function TodoIconPicker({ selectedSlot, onSelect, onClose }: TodoIconPickerProps) {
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
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold" id="todo-icon-picker-heading">아이콘 정하기</h2>
        <button aria-label="닫기" className="rounded-md px-2 text-2xl leading-none hover:bg-button-hover" onClick={() => dialogRef.current?.close()} type="button">×</button>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3" role="group" aria-label="아이콘 선택">
        {todoIconOptions.map((name, index) => {
          const slot = index + 1
          return (
            <button
              aria-label={`${name} 아이콘`}
              aria-pressed={selectedSlot === slot}
              className={`flex items-center justify-center rounded-lg border p-2 ${selectedSlot === slot ? 'border-accent bg-accent-soft' : 'border-line bg-surface hover:border-accent hover:bg-button-hover'}`}
              key={slot}
              onClick={() => { onSelect(slot); dialogRef.current?.close() }}
              type="button"
            >
              <TodoCategoryIcon className="size-10" slot={slot} />
            </button>
          )
        })}
      </div>
    </dialog>
  )
}
