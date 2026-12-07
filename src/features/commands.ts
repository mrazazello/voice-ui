// Все голосовые команды приложения: собираются из фич.
// Файл без React/MobX — его импортирует и API.
import { unknownCommand, UNKNOWN, type CommandArgs, type UnknownCommand } from '../../shared/command.js'
import { createDocumentCommand, type CreateDocumentCommand } from './DocCreate/command.js'
import { showDocumentsCommand, type ShowDocumentsCommand } from './DocList/command.js'
import { changeLocationCommand, type ChangeLocationCommand } from './LocationSelector/command.js'

export type VoiceCommand =
  | ChangeLocationCommand
  | CreateDocumentCommand
  | ShowDocumentsCommand
  | UnknownCommand

export type CommandName = VoiceCommand['command']

// Ответ /api/voice-message
export type VoiceCommandResponse = VoiceCommand & { reply: string | null }

// Порядок задаёт порядок функций и разделов в системной инструкции; unknown — последним
export const COMMAND_DEFINITIONS = [
  changeLocationCommand,
  createDocumentCommand,
  showDocumentsCommand,
  unknownCommand,
]

const findDefinition = (name: unknown) =>
  COMMAND_DEFINITIONS.find((definition) => definition.name === name)

// Приводит ответ модели к известной команде: неизвестное имя → unknown
export function toVoiceCommand(name: unknown, args: CommandArgs): VoiceCommand {
  return (findDefinition(name)?.parse(args) as VoiceCommand | undefined) ?? { command: UNKNOWN }
}

// Команда понятна, но не хватает значения — пользователя просят уточнить
export function needsClarification(command: VoiceCommand): boolean {
  const definition = findDefinition(command.command) as
    | { needsClarification?: (command: VoiceCommand) => boolean }
    | undefined
  return definition?.needsClarification?.(command) ?? false
}

export { UNKNOWN }
