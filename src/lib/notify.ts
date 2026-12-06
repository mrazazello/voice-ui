import { toast } from 'sonner'
import { COMMANDS, type VoiceCommandResponse } from '../../shared/commands'

// Все уведомления приложения идут через этот модуль, вьюмодель не знает про sonner
export const notify = {
  error(message: string) {
    toast.error(message)
  },

  success(message: string) {
    toast.success(message)
  },

  // handled — нашёлся ли на экране компонент, который выполнил команду
  command(response: VoiceCommandResponse, handled: boolean) {
    const { reply } = response
    if (response.command === COMMANDS.unknown) {
      toast.warning(reply ?? 'Команда не распознана')
    } else if (response.command === COMMANDS.changeLocation && response.param === null) {
      // Команда понятна, но значение нужно уточнить
      toast.info(reply ?? 'Уточните запрос')
    } else if (!handled) {
      toast.warning('Эта команда недоступна на текущем экране')
    } else {
      toast.success(reply ?? 'Готово')
    }
  },
}
