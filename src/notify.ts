import { toast } from 'sonner'
import { COMMANDS, type VoiceCommandResponse } from '../shared/commands'

const SENDING_TOAST_ID = 'sending'

// Все уведомления приложения идут через этот модуль, вьюмодель не знает про sonner
export const notify = {
  error(message: string) {
    toast.error(message)
  },

  success(message: string) {
    toast.success(message)
  },

  sending() {
    toast.loading('Отправка…', { id: SENDING_TOAST_ID })
  },

  sendFailed(message: string) {
    toast.error(message, { id: SENDING_TOAST_ID })
  },

  // handled — нашёлся ли на экране компонент, который выполнил команду
  command(response: VoiceCommandResponse, handled: boolean) {
    const options = { id: SENDING_TOAST_ID }
    const { reply } = response
    if (response.command === COMMANDS.unknown) {
      toast.warning(reply ?? 'Команда не распознана', options)
    } else if (response.command === COMMANDS.changeLocation && response.param === null) {
      // Команда понятна, но значение нужно уточнить
      toast.info(reply ?? 'Уточните запрос', options)
    } else if (!handled) {
      toast.warning('Эта команда недоступна на текущем экране', options)
    } else {
      toast.success(reply ?? 'Готово', options)
    }
  },

}
