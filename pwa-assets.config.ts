import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

const iconBackground = { background: '#fff' }

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding: 0.13, resizeOptions: iconBackground },
    apple: { ...minimal2023Preset.apple, resizeOptions: iconBackground },
  },
  images: ['public/pwa-icon.svg'],
})
