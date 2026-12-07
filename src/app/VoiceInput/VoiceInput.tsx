import { useEffect, useState, type FormEvent } from 'react'
import { observer } from 'mobx-react-lite'
import { Waveform } from '../../ui/Waveform/Waveform'
import { VoiceInputViewModel } from './VoiceInputViewModel'
import './VoiceInput.css'

const formatDuration = (seconds: number) => {
  const total = Math.floor(seconds)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

// Голосовой ввод: запись, отправка на /api/voice-message и публикация команды в шину
export const VoiceInput = observer(function VoiceInput() {
  const [vm] = useState(() => new VoiceInputViewModel())

  useEffect(() => vm.dispose, [vm])

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    void vm.submit()
  }

  const recordTitle = !vm.isRecordingSupported
    ? 'Audio recording is not supported by this browser'
    : vm.isRecording
      ? 'Stop recording'
      : 'Start recording'

  return (
    <section className="voice-panel" aria-label="Voice control">
      <div className="composer">
        <p className="hint" id="voice-hint">
          Say a voice command to control the interface
        </p>
        <form
          className={`voice-input${vm.isSending ? ' sending' : ''}`}
          onSubmit={handleSubmit}
          aria-busy={vm.isSending}
          aria-describedby="voice-hint"
        >
          {vm.isRecording ? (
            <div className="recording-indicator">
              <Waveform analyser={vm.analyser} />
              <span className="duration">{formatDuration(vm.elapsedMs / 1000)}</span>
            </div>
          ) : vm.status === 'processing' ? (
            <div className="recording-indicator status-text">Processing recording…</div>
          ) : vm.audio ? (
            <div className="recording-indicator">
              <span className="audio-chip">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 10h2v4H3zm4-3h2v10H7zm4-4h2v18h-2zm4 4h2v10h-2zm4 3h2v4h-2z" />
                </svg>
                {formatDuration(vm.audioDuration)}
                <button
                  type="button"
                  className="chip-remove"
                  onClick={vm.removeAudio}
                  disabled={vm.isBusy}
                  aria-label="Delete recording"
                  title="Delete recording"
                >
                  ×
                </button>
              </span>
            </div>
          ) : (
            <div className="recording-indicator status-text">Tap the microphone</div>
          )}
          <button
            type="button"
            className={`icon-button record${vm.isRecording ? ' recording' : ''}`}
            onClick={vm.toggleRecording}
            disabled={!vm.isRecordingSupported || vm.isBusy}
            aria-pressed={vm.isRecording}
            aria-label={recordTitle}
            title={recordTitle}
          >
            {vm.isRecording ? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="6" y="6" width="12" height="12" rx="2" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z" />
              </svg>
            )}
          </button>
          <button
            type="submit"
            className={`icon-button send${vm.isSending ? ' loading' : ''}`}
            disabled={!vm.canSubmit}
            aria-label={vm.isSending ? 'Sending…' : 'Send'}
            title={vm.isSending ? 'Sending…' : 'Send'}
          >
            {vm.isSending ? (
              <span className="spinner" aria-hidden="true" />
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3.4 20.4 21 12 3.4 3.6 3.39 10.2 15 12l-11.61 1.8.01 6.6Z" />
              </svg>
            )}
          </button>
        </form>
        <textarea
          className="response"
          readOnly
          value={vm.lastCommand ? JSON.stringify(vm.lastCommand, null, 2) : ''}
          placeholder="The model response will appear here"
          aria-label="Model response"
          rows={5}
        />
      </div>
    </section>
  )
})
