import { useEffect, useState } from 'react'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

function isIosDevice() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

export function PwaInstallCard() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
  const [message, setMessage] = useState('')
  const [isIos] = useState(isIosDevice)

  useEffect(() => {
    const handlePrompt = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as BeforeInstallPromptEvent)
    }
    const handleInstalled = () => {
      setInstalled(true)
      setInstallPrompt(null)
    }
    window.addEventListener('beforeinstallprompt', handlePrompt)
    window.addEventListener('appinstalled', handleInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', handlePrompt)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [])

  async function install() {
    if (!installPrompt) return
    await installPrompt.prompt()
    const choice = await installPrompt.userChoice
    setMessage(choice.outcome === 'accepted' ? '홈 화면에 추가했어요.' : '설치를 취소했어요.')
    setInstallPrompt(null)
  }

  if (installed) return null

  return (
    <section aria-labelledby="pwa-install-heading" className="border-t border-line py-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-ink" id="pwa-install-heading">폰과 PC에 앱처럼 추가</h2>
          <p className="mt-1 text-sm leading-6 text-muted">홈 화면이나 작업표시줄에서 DOING-list를 바로 열 수 있어요.</p>
        </div>
        {installPrompt && <button className="shrink-0 rounded-md bg-ink px-3 py-2 text-sm font-semibold text-on-solid hover:bg-accent" onClick={() => { void install() }} type="button">설치</button>}
      </div>
      {isIos && <p className="mt-4 rounded-md border border-line bg-surface-muted px-3 py-2 text-sm leading-6 text-ink">Safari의 공유 버튼을 누른 뒤 <strong>홈 화면에 추가</strong>를 선택하세요.</p>}
      {!isIos && !installPrompt && <p className="mt-4 text-xs leading-5 text-muted">브라우저 메뉴에서 ‘홈 화면에 추가’ 또는 ‘앱 설치’를 선택할 수 있어요.</p>}
      {message && <p className="mt-3 text-xs font-semibold text-accent" role="status">{message}</p>}
    </section>
  )
}
