'use client'

import { Volume2, VolumeX } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Locale } from '@/i18n/config'

function playRain(context: AudioContext) {
  // Bake the distant wash and short glass taps once, without a timer or audio worklet.
  const rate = 24000
  const rain = context.createBuffer(2, rate * 12, rate)
  for (let channel = 0; channel < rain.numberOfChannels; channel++) {
    const samples = rain.getChannelData(channel)
    let wash = 0
    for (let i = 0; i < samples.length; i++) {
      const noise = Math.random() - 0.5
      wash += (noise - wash) * 0.1
      samples[i] = wash * 0.16 + noise * 0.008
    }
    for (let i = 0; i + 400 < samples.length; i += Math.floor(60 + Math.random() * 1880)) {
      const pitch = 0.13 + Math.random() * 0.42
      let tap = 0.075 * Math.random() ** 3
      for (let j = 0; j < 400; j++) {
        samples[i + j]! += tap * (Math.random() - 0.5 + 0.6 * Math.sin(j * pitch))
        tap *= 0.988
      }
    }
  }
  const source = context.createBufferSource()
  source.buffer = rain
  source.loop = true
  source.connect(context.destination)
  source.start()
}

export function RainAudio({ locale }: { locale: Locale }) {
  const [audio, setAudio] = useState<AudioContext | null>(null)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    if (!audio) return
    const sync = () => {
      const change = document.hidden ? audio.suspend() : audio.resume()
      change.catch(() => setAudio((current) => (current === audio ? null : current)))
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      document.removeEventListener('visibilitychange', sync)
      void audio.close()
    }
  }, [audio])

  function toggle() {
    if (audio) return setAudio(null)
    let context
    try {
      context = new AudioContext()
      playRain(context)
      setAudio(context)
    } catch {
      void context?.close()
      setUnavailable(true)
    }
  }

  const en = locale === 'en'
  const labels = en
    ? { unavailable: 'Rain audio unavailable', off: 'Mute rain', on: 'Play rain' }
    : { unavailable: '当前浏览器无法播放雨声', off: '关闭雨声', on: '开启雨声' }
  const label = unavailable ? labels.unavailable : audio ? labels.off : labels.on
  const Icon = audio ? Volume2 : VolumeX
  return (
    <button
      type="button"
      className="matrix-audio"
      disabled={unavailable}
      aria-pressed={!!audio}
      aria-label={label}
      title={label}
      onClick={toggle}
    >
      <Icon size={17} aria-hidden="true" />
      <span>{en ? 'Rain' : '环境音'}</span>
    </button>
  )
}
