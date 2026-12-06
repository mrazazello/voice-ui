// Голосовые команды UI: единый контракт для API (описания функций модели) и фронта (шина команд)
import { isIsoDate } from './dates.js'
import { isLocationSlug, type LocationSlug } from './locations.js'

export const COMMANDS = {
  changeLocation: 'change-location',
  createDocument: 'create-document',
  showDocuments: 'show-documents',
  unknown: 'unknown',
} as const

export type VoiceCommand =
  | { command: typeof COMMANDS.changeLocation; param: LocationSlug | null }
  | {
      command: typeof COMMANDS.createDocument
      // Поля, которые пользователь продиктовал; null — не назвал
      title: string | null
      date: string | null // YYYY-MM-DD
      description: string | null
    }
  | { command: typeof COMMANDS.showDocuments }
  | { command: typeof COMMANDS.unknown }

export type CommandName = VoiceCommand['command']

// Ответ /api/voice-message
export type VoiceCommandResponse = VoiceCommand & { reply: string | null }

const nonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim() ? value.trim() : null

// Приводит то, что вернула модель, к известной команде:
// неизвестное имя → unknown, недопустимые значения → null
export function toVoiceCommand(name: unknown, args: Record<string, unknown>): VoiceCommand {
  switch (name) {
    case COMMANDS.changeLocation:
      return { command: name, param: isLocationSlug(args.param) ? args.param : null }
    case COMMANDS.createDocument:
      return {
        command: name,
        title: nonEmptyString(args.title),
        date: isIsoDate(args.date) ? args.date : null,
        description: nonEmptyString(args.description),
      }
    case COMMANDS.showDocuments:
      return { command: name }
    default:
      return { command: COMMANDS.unknown }
  }
}
