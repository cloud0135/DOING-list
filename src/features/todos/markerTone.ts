const tones = ['peach', 'butter', 'mint', 'sky', 'lavender'] as const

function toneIndex(todoId: string) {
  const hash = [...todoId].reduce((value, character) => (value * 31 + character.charCodeAt(0)) >>> 0, 0)
  return hash % tones.length
}

export function markerToneForTodo(todoId: string) {
  return `marker-${tones[toneIndex(todoId)]}`
}

export function progressToneForTodo(todoId: string) {
  return `progress-${tones[(toneIndex(todoId) + 2) % tones.length]}`
}
