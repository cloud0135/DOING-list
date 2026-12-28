import { useEffect, useState } from 'react'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

function isIosDevice() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

function isMobileDevice() {
  return /Android|iPad|iPhone|iPod/i.test(navigator.userAgent)
}

export function PwaInstallCard() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
  const [message, setMessage] = useState('')
  const [isIos] = useState(isIosDevice)
  const [isMobile] = useState(isMobileDevice)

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
    try {
      await installPrompt.prompt()
      const choice = await installPrompt.userChoice
      if (choice.outcome === 'accepted') setInstalled(true)
      else setMessage('설치를 취소했어요. 브라우저 메뉴에서 다시 설치할 수 있어요.')
      setInstallPrompt(null)
    } catch {
      setMessage('설치 창을 열지 못했어요. 브라우저 메뉴에서 앱 설치를 선택해 주세요.')
    }
  }

  if (installed) return null

  return (
    <section aria-labelledby="pwa-install-heading" className="border-t border-line py-7">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-ink" id="pwa-install-heading">DOING을 앱으로 설치</h2>
          <p className="mt-1 text-sm leading-6 text-muted">DOING 아이콘으로 실행하고, 브라우저 주소창 없이 독립된 창에서 사용할 수 있어요.</p>
        </div>
        {installPrompt && <button className="shrink-0 rounded-md bg-ink px-3 py-2 text-sm font-semibold text-on-solid hover:bg-accent" onClick={() => { void install() }} type="button">앱 설치</button>}
      </div>
      {!window.isSecureContext && <p className="mt-4 text-sm text-muted">앱 설치는 배포된 HTTPS 주소 또는 localhost에서 사용할 수 있어요.</p>}
      {isIos && <p className="mt-4 rounded-md border border-line bg-surface-muted px-3 py-2 text-sm leading-6 text-ink">iPhone/iPad: Safari에서 배포 주소를 열고 <strong>공유 → 홈 화면에 추가</strong>를 선택하세요.</p>}
      {!isIos && !installPrompt && <p className="mt-4 rounded-md border border-line bg-surface-muted px-3 py-2 text-sm leading-6 text-ink">{isMobile ? 'Android: Chrome 메뉴에서 앱 설치 또는 홈 화면에 추가를 선택하세요.' : 'PC: Chrome/Edge 주소창의 설치 아이콘 또는 메뉴의 앱 설치를 선택하세요. 단순 바로가기 만들기와는 달라요.'}</p>}
      <p className="mt-3 text-xs leading-5 text-muted">미니 창은 설치한 DOING 앱에서 여는 별도 화면이며, 독립된 설치 앱은 아니에요.</p>
      {message && <p className="mt-3 text-xs font-semibold text-accent" role="status">{message}</p>}
    </section>
  )
}
