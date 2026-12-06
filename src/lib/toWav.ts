// MediaRecorder пишет в webm/opus (Chrome, Firefox) или mp4/aac (Safari).
// Gemini такие контейнеры официально не принимает, поэтому перекодируем запись
// в WAV: моно, 16 кГц, 16 бит — модель всё равно понижает звук до 16 кГц.
const TARGET_SAMPLE_RATE = 16_000

export type WavResult = { blob: Blob; duration: number }

export async function toWav(recording: Blob): Promise<WavResult> {
  const decoded = await new OfflineAudioContext(1, 1, TARGET_SAMPLE_RATE).decodeAudioData(
    await recording.arrayBuffer(),
  )

  const length = Math.max(1, Math.ceil(decoded.duration * TARGET_SAMPLE_RATE))
  const context = new OfflineAudioContext(1, length, TARGET_SAMPLE_RATE)
  const source = context.createBufferSource()
  source.buffer = decoded
  source.connect(context.destination)
  source.start()
  const rendered = await context.startRendering()

  return {
    blob: encodeWav(rendered.getChannelData(0), TARGET_SAMPLE_RATE),
    duration: decoded.duration,
  }
}

function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const bytesPerSample = 2
  const dataSize = samples.length * bytesPerSample
  const view = new DataView(new ArrayBuffer(44 + dataSize))

  const writeString = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i))
  }

  writeString(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true) // размер fmt-блока
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 1, true) // моно
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * bytesPerSample, true)
  view.setUint16(32, bytesPerSample, true)
  view.setUint16(34, 8 * bytesPerSample, true)
  writeString(36, 'data')
  view.setUint32(40, dataSize, true)

  for (let i = 0, offset = 44; i < samples.length; i++, offset += bytesPerSample) {
    const sample = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true)
  }

  return new Blob([view], { type: 'audio/wav' })
}
