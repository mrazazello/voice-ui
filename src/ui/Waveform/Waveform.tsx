import { useEffect, useRef } from 'react'

const BAR_WIDTH = 3
const BAR_GAP = 2
const SAMPLE_INTERVAL_MS = 50
const MIN_BAR_HEIGHT = 2

type Props = { analyser: AnalyserNode | null }

// Бегущие столбики громкости: новый столбик появляется справа и уезжает влево
export function Waveform({ analyser }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const levels: number[] = []
    const samples = analyser ? new Float32Array(analyser.fftSize) : null
    let lastSampleAt = 0
    let frame = 0

    const draw = (now: number) => {
      const dpr = window.devicePixelRatio || 1
      const { clientWidth: width, clientHeight: height } = canvas
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr
        canvas.height = height * dpr
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const maxBars = Math.ceil(width / (BAR_WIDTH + BAR_GAP))
      if (analyser && samples && now - lastSampleAt >= SAMPLE_INTERVAL_MS) {
        lastSampleAt = now
        analyser.getFloatTimeDomainData(samples)
        let sum = 0
        for (const sample of samples) sum += sample * sample
        const rms = Math.sqrt(sum / samples.length)
        levels.push(Math.min(1, rms * 5))
        if (levels.length > maxBars) levels.splice(0, levels.length - maxBars)
      }

      ctx.clearRect(0, 0, width, height)
      ctx.fillStyle = getComputedStyle(canvas).color
      for (let i = 0; i < maxBars; i++) {
        const level = levels[levels.length - 1 - i] ?? 0
        const barHeight = Math.max(MIN_BAR_HEIGHT, level * height)
        const x = width - (i + 1) * (BAR_WIDTH + BAR_GAP)
        ctx.beginPath()
        ctx.roundRect(x, (height - barHeight) / 2, BAR_WIDTH, barHeight, BAR_WIDTH / 2)
        ctx.fill()
      }

      frame = requestAnimationFrame(draw)
    }

    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [analyser])

  return <canvas ref={canvasRef} className="waveform" aria-hidden="true" />
}
