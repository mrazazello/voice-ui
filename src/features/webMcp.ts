import type { CommandArgs, CommandDefinition } from '../../shared/command'
import { registerWebMcpTool } from '../lib/webMcp'
import { commandBus } from './commandBus'
import type { VoiceCommand } from './commands'

// Публикует команду фичи как инструмент WebMCP. Вызов инструмента внешним агентом
// идёт через ту же шину, что и наш голосовой помощник: срабатывают те же
// обработчики, и открытые окна так же закрываются при чужой команде.
export function registerCommandTool<C extends VoiceCommand>(
  definition: CommandDefinition<C>,
  signal: AbortSignal,
) {
  // propertyOrdering нужен только Gemini — агентам отдаём чистую JSON Schema
  const { propertyOrdering: _ordering, ...inputSchema } = definition.parameters

  registerWebMcpTool(
    {
      name: definition.name,
      description: definition.description,
      inputSchema,
      execute: (input) => {
        const command = definition.parse(toArgs(input))
        if (definition.needsClarification?.(command)) {
          return `Not executed: a required value is missing or not allowed. ${definition.description}`
        }
        return commandBus.publish(command)
          ? `Done: ${definition.name}`
          : `Not executed: ${definition.name} is not available on the current screen`
      },
    },
    signal,
  )
}

// Старые версии Chrome передавали аргументы строкой JSON
function toArgs(input: unknown): CommandArgs {
  if (typeof input === 'string') {
    try {
      return toArgs(JSON.parse(input))
    } catch {
      return {}
    }
  }
  return input && typeof input === 'object' ? (input as CommandArgs) : {}
}
