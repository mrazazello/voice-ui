import { toast } from 'sonner'
import type { UiCommand } from './VoiceInputViewModel'

const SENDING_TOAST_ID = 'sending'

// Все уведомления приложения идут через этот модуль, вьюмодель не знает про sonner
export const notify = {
  error(message: string) {
    toast.error(message)
  },

  sending() {
    toast.loading('Отправка…', { id: SENDING_TOAST_ID })
  },

  sendFailed(message: string) {
    toast.error(message, { id: SENDING_TOAST_ID })
  },

  command({ command, param, reply }: UiCommand) {
    const options = { id: SENDING_TOAST_ID }
    if (command === 'unknown') {
      toast.warning(reply ?? 'Команда не распознана', options)
    } else if (param === null && command !== 'reset-ui') {
      // Команда понятна, но значение нужно уточнить
      toast.info(reply ?? 'Уточните запрос', options)
    } else {
      toast.success(reply ?? 'Готово', options)
    }
  },
}
