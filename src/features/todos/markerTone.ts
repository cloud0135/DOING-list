const tones = ['rose', 'lemon', 'mint', 'sky', 'lilac'] as const

export function markerToneForTodo(todoId: string) {
  const hash = [...todoId].reduce((value, character) => (value * 31 + character.charCodeAt(0)) >>> 0, 0)
  return `marker-${tones[hash % tones.length]}`
}
