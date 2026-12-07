// Общий механизм голосовых команд. Сами команды описаны в фичах: src/features/*/command.ts

export type JsonSchemaObject = {
  type: 'object'
  properties: Record<string, unknown>
  required?: string[]
  propertyOrdering?: string[]
}

export type CommandArgs = Record<string, unknown>

// Описание одной команды: из него API собирает функцию для модели и раздел
// системной инструкции, а фронт — разбирает и проверяет ответ
export type CommandDefinition<C extends { command: string }> = {
  name: C['command']
  // Когда модели вызывать эту функцию
  description: string
  // Параметры функции; поле reply добавляется автоматически
  parameters: JsonSchemaObject
  // Раздел системной инструкции: что делает команда и какие у неё значения
  instruction: string
  // Приводит аргументы от модели к команде; недопустимые значения → null
  parse: (args: CommandArgs) => C
  // Команда понятна, но не хватает значения — пользователя просят уточнить
  needsClarification?: (command: C) => boolean
}

export const UNKNOWN = 'unknown'
export type UnknownCommand = { command: typeof UNKNOWN }

// Запасная команда: само действие не поддерживается
export const unknownCommand: CommandDefinition<UnknownCommand> = {
  name: UNKNOWN,
  description:
    'Call ONLY when the requested action itself is not one of the supported commands (for example "create a case", "delete the user", "создай кейс") or the request is not about controlling the UI. Do NOT call it when the action is supported but its value is missing or unknown - call that command without the value instead.',
  parameters: { type: 'object', properties: {} },
  instruction: '`unknown` - the action is not supported. No parameters.',
  parse: () => ({ command: UNKNOWN }),
}

export const nonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim() ? value.trim() : null
