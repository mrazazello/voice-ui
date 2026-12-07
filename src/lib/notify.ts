import { toast } from 'sonner'

// Все уведомления приложения идут через этот модуль, вьюмодели не знают про sonner
export const notify = {
  success(message: string) {
    toast.success(message)
  },

  info(message: string) {
    toast.info(message)
  },

  warning(message: string) {
    toast.warning(message)
  },

  error(message: string) {
    toast.error(message)
  },
}
