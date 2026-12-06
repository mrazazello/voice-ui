// Голосовые команды UI: единый контракт для API (описания функций модели) и фронта (шина команд)
import { isLocationSlug, type LocationSlug } from './locations.js'

export const COMMANDS = {
  changeLocation: 'change-location',
  createDocument: 'create-document',
  showDocuments: 'show-documents',
  unknown: 'unknown',
} as const

export type VoiceCommand =
  | { command: typeof COMMANDS.changeLocation; param: LocationSlug | null }
  | { command: typeof COMMANDS.createDocument }
  | { command: typeof COMMANDS.showDocuments }
  | { command: typeof COMMANDS.unknown }

export type CommandName = VoiceCommand['command']

// Ответ /api/voice-message
export type VoiceCommandResponse = VoiceCommand & { reply: string | null }

// Приводит то, что вернула модель, к известной команде:
// неизвестное имя → unknown, недопустимый param → null
export function toVoiceCommand(name: unknown, param: unknown): VoiceCommand {
  switch (name) {
    case COMMANDS.changeLocation:
      return { command: name, param: isLocationSlug(param) ? param : null }
    case COMMANDS.createDocument:
    case COMMANDS.showDocuments:
      return { command: name }
    default:
      return { command: COMMANDS.unknown }
  }
}
