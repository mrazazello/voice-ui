import { makeAutoObservable, observableRef, runInAction } from 'mobx'
import { toIsoDate } from '../../../shared/dates'
import { commandBus } from '../../features/commandBus'
import { needsClarification, UNKNOWN, type VoiceCommandResponse } from '../../features/commands'
import { toWav } from '../../lib/toWav'
import { notify } from '../../lib/notify'

// Vercel Functions принимают тело до 4.5 МБ; WAV 16 кГц/16 бит ≈ 32 КБ/с
const MAX_DURATION_MS = 120_000
const TIMER_INTERVAL_MS = 250

type Status = 'idle' | 'recording' | 'processing' | 'sending'

export class VoiceInputViewModel {
  status: Status = 'idle'
  audio: Blob | null = null
  audioDuration = 0
  elapsedMs = 0
  analyser: AnalyserNode | null = null
  lastCommand: VoiceCommandResponse | null = null

  readonly isRecordingSupported =
    typeof MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)

  private stream: MediaStream | null = null
  private recorder: MediaRecorder | null = null
  private audioContext: AudioContext | null = null
  private timer: ReturnType<typeof setInterval> | null = null
  private startedAt = 0
  private submitAfterRecording = false

  constructor() {
    makeAutoObservable<
      this,
      'stream' | 'recorder' | 'audioContext' | 'timer' | 'startedAt' | 'submitAfterRecording'
    >(
      this,
      {
        audio: observableRef,
        analyser: observableRef,
        lastCommand: observableRef,
        stream: false,
        recorder: false,
        audioContext: false,
        timer: false,
        startedAt: false,
        submitAfterRecording: false,
      },
      { autoBind: true },
    )
  }

  get isRecording() {
    return this.status === 'recording'
  }

  get isSending() {
    return this.status === 'sending'
  }

  get isBusy() {
    return this.status === 'processing' || this.status === 'sending'
  }

  get canSubmit() {
    return (
      (this.status === 'idle' || this.status === 'recording') &&
      (this.isRecording || this.audio !== null)
    )
  }

  toggleRecording() {
    if (this.isRecording) this.stopRecording()
    else if (this.status === 'idle') void this.startRecording()
  }

  removeAudio() {
    this.audio = null
    this.audioDuration = 0
  }

  async submit() {
    if (!this.canSubmit) return

    // Отправка во время записи: сначала дописываем и перекодируем звук
    if (this.isRecording) {
      this.submitAfterRecording = true
      this.stopRecording()
      return
    }

    this.status = 'sending'
    this.lastCommand = null

    const form = new FormData()
    if (this.audio) form.append('audio', this.audio, 'voice-message.wav')
    // Модели нужна дата пользователя, чтобы понимать «завтра», «в пятницу»
    form.append('today', toIsoDate(new Date()))

    try {
      const response = await fetch('/api/voice-message', { method: 'POST', body: form })
      const body = (await response.json().catch(() => null)) as
        | (VoiceCommandResponse & { error?: string })
        | null
      if (!response.ok || !body) {
        throw new Error(body?.error ?? `Server error: ${response.status}`)
      }
      runInAction(() => {
        this.lastCommand = body
        this.removeAudio()
        this.status = 'idle'
      })
      // Выполнять команду будут компоненты, подписанные на шину.
      // unknown не публикуем: действия нет, и открытые окна не должны закрываться
      const handled = body.command !== UNKNOWN && commandBus.publish(body)
      this.reportResult(body, handled)
    } catch (error) {
      runInAction(() => {
        this.status = 'idle'
      })
      notify.error(error instanceof Error ? error.message : 'Failed to send the message')
    }
  }

  // Итог команды в тостере: результат, просьба уточнить или предупреждение
  private reportResult(response: VoiceCommandResponse, handled: boolean) {
    const { reply } = response
    if (response.command === UNKNOWN) {
      notify.warning(reply ?? 'Command not recognized')
    } else if (needsClarification(response)) {
      notify.info(reply ?? 'Please clarify your request')
    } else if (!handled) {
      notify.warning('This command is not available on the current screen')
    } else {
      notify.success(reply ?? 'Done')
    }
  }

  dispose() {
    this.submitAfterRecording = false
    if (this.recorder) this.recorder.onstop = null
    this.releaseDevices()
    if (this.isRecording) this.status = 'idle'
  }

  private async startRecording() {
    this.status = 'recording'
    this.elapsedMs = 0

    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      runInAction(() => {
        this.status = 'idle'
      })
      notify.error('No access to the microphone')
      return
    }

    // Запись успели остановить, пока браузер спрашивал разрешение
    if (this.status !== 'recording') {
      stream.getTracks().forEach((track) => track.stop())
      return
    }

    const audioContext = new AudioContext()
    const analyser = audioContext.createAnalyser()
    analyser.fftSize = 1024
    audioContext.createMediaStreamSource(stream).connect(analyser)

    const recorder = new MediaRecorder(stream)
    const chunks: Blob[] = []
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data)
    }
    recorder.onstop = () => void this.finishRecording(new Blob(chunks, { type: recorder.mimeType }))
    recorder.start()

    runInAction(() => {
      this.stream = stream
      this.audioContext = audioContext
      this.recorder = recorder
      this.analyser = analyser
      this.startedAt = performance.now()
      this.timer = setInterval(this.tick, TIMER_INTERVAL_MS)
    })
  }

  private tick() {
    this.elapsedMs = performance.now() - this.startedAt
    if (this.elapsedMs >= MAX_DURATION_MS) this.stopRecording()
  }

  private stopRecording() {
    if (!this.isRecording) return

    if (!this.recorder) {
      // Разрешение на микрофон ещё не получено — записывать нечего
      this.status = 'idle'
      this.submitAfterRecording = false
      return
    }

    this.status = 'processing'
    this.releaseDevices()
  }

  private releaseDevices() {
    if (this.timer) clearInterval(this.timer)
    if (this.recorder?.state === 'recording') this.recorder.stop()
    this.stream?.getTracks().forEach((track) => track.stop())
    void this.audioContext?.close()

    this.timer = null
    this.recorder = null
    this.stream = null
    this.audioContext = null
    this.analyser = null
  }

  private async finishRecording(recording: Blob) {
    try {
      const { blob, duration } = await toWav(recording)
      runInAction(() => {
        this.audio = blob
        this.audioDuration = duration
        this.status = 'idle'
      })
    } catch {
      runInAction(() => {
        this.status = 'idle'
        this.submitAfterRecording = false
      })
      notify.error('Failed to process the recording')
      return
    }

    if (this.submitAfterRecording) {
      this.submitAfterRecording = false
      await this.submit()
    }
  }
}
