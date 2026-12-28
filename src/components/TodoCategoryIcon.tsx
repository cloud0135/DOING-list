import type { ReactNode } from 'react'

const pink = '#f2adc5'
const butter = '#f8e9ad'
const mint = '#bae8ce'
const sky = '#b7dcf7'
const lavender = '#d2ccf8'
const paper = 'var(--color-paper)'

const artwork: Record<number, ReactNode> = {
  1: <><path d="M7 22 21 5c1.4-1.7 3.3-1.8 4.9-.4l1.2 1c1.6 1.3 1.7 3.2.3 4.8L13.1 27 5 29Z" fill={butter}/><path d="M5 29 7 22l6 5Z" fill="#e6cd83"/><path d="m19.5 6.8 6 5.2-1.7 2-6-5.2Z" fill="#fff5d3"/></>,
  2: <><rect x="4" y="5" width="24" height="18" rx="3.5" fill={sky}/><rect x="7" y="8" width="18" height="12" rx="1.8" fill="#ddecfa"/><path d="M3 25c0-1.1.9-2 2-2h22c1.1 0 2 .9 2 2v1c0 1.7-1.4 3-3 3H6c-1.7 0-3-1.3-3-3Z" fill={mint}/><rect x="13" y="25" width="6" height="1.5" rx=".75" fill="#9bd9bb"/></>,
  3: <><rect x="3" y="12" width="5" height="8" rx="2.5" fill={pink}/><rect x="7" y="9" width="5" height="14" rx="2.5" fill={pink}/><rect x="10" y="14" width="12" height="4" rx="2" fill={pink}/><rect x="20" y="9" width="5" height="14" rx="2.5" fill={pink}/><rect x="24" y="12" width="5" height="8" rx="2.5" fill={pink}/></>,
  4: <path d="M3 17c-.9-.4-.7-1.8.3-2.1L13 12l9.1-8.2c2.5-2.2 5.7-.7 5.7 2.4 0 .9-.4 1.8-1.1 2.6L18 18l-2.9 10.7c-.3 1-1.7 1.2-2.1.3l-4-8-6-4Z" fill={sky}/>,
  5: <><rect x="4" y="11" width="24" height="17" rx="4" fill={lavender}/><path d="M11 11V9c0-2.4 1.7-4 4-4h2c2.3 0 4 1.6 4 4v2h-3V9c0-.7-.4-1-1-1h-2c-.6 0-1 .3-1 1v2Z" fill={lavender}/><path d="M4 18c7.2 5 16.8 5 24 0v4c-7.6 4.6-16.4 4.6-24 0Z" fill="#bdb3ef"/><rect x="13" y="19" width="6" height="3" rx="1.5" fill={paper}/></>,
  6: <><path d="M5 13 16 5l11 8v15H5Z" fill={butter}/><path d="M3 13 16 3l13 10-2.1 2.6L16 7.5 5.1 15.6Z" fill={pink}/><rect x="13" y="20" width="6" height="8" rx="2" fill="#e7d58f"/><rect x="8" y="15" width="3" height="4" rx="1" fill={paper}/><rect x="21" y="15" width="3" height="4" rx="1" fill={paper}/></>,
  7: <><path d="M8 3h11l7 7v18a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" fill="none" stroke="var(--color-line)" strokeLinejoin="round" strokeWidth="2"/><path d="M19 3v7h7M11 16h10M11 21h10M11 26h7" fill="none" stroke="var(--color-line)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></>,
  8: <><rect x="5" y="5" width="22" height="24" rx="3" fill={mint}/><rect x="3" y="27" width="26" height="3" rx="1.5" fill={mint}/><rect x="9" y="9" width="4" height="4" rx="1" fill={lavender}/><rect x="19" y="9" width="4" height="4" rx="1" fill={lavender}/><rect x="9" y="16" width="4" height="4" rx="1" fill={lavender}/><rect x="19" y="16" width="4" height="4" rx="1" fill={lavender}/><path d="M13 29v-5c0-1.1.9-2 2-2h2c1.1 0 2 .9 2 2v5Z" fill={lavender}/></>,
  10: <path d="M16 27.5c-2.8 0-5-2.5-8.4-5.4C3.9 18.9 3 16.5 3 13.6 3 9.5 5.8 7 9.7 7c2.6 0 4.8 1.4 6.3 3.2C17.5 8.4 19.7 7 22.3 7c3.9 0 6.7 2.5 6.7 6.6 0 2.9-.9 5.3-4.6 8.5-3.4 2.9-5.6 5.4-8.4 5.4Z" fill={pink}/>,
  11: <><path d="M4 10c0-1.7 1.3-3 3-3h7l3 3h8c1.7 0 3 1.3 3 3v13c0 1.7-1.3 3-3 3H7c-1.7 0-3-1.3-3-3Z" fill={butter}/><path d="M4 16c0-1.7 1.3-3 3-3h18c1.7 0 3 1.3 3 3v10c0 1.7-1.3 3-3 3H7c-1.7 0-3-1.3-3-3Z" fill={sky}/></>,
}

export function TodoCategoryIcon({ slot, className = 'size-7' }: { slot: number | null; className?: string }) {
  if (slot === 9) return <img alt="" aria-hidden="true" className={`todo-star-icon ${className}`} src="/icons/doing-star.png" />
  if (!slot || !artwork[slot]) return <span aria-hidden="true">+</span>
  return <svg aria-hidden="true" className={className} viewBox="0 0 32 32">{artwork[slot]}</svg>
}
