import type { CommandName, VoiceCommand } from '../../shared/commands'

type CommandOf<N extends CommandName> = Extract<VoiceCommand, { command: N }>
type Handler<N extends CommandName> = (command: CommandOf<N>) => void
type AnyHandler = (command: VoiceCommand) => void

// Шина голосовых команд: публикатор не знает, кто подписан,
// а каждый компонент сам решает, на какие команды реагировать
export class CommandBus {
  private handlers = new Map<CommandName, Set<AnyHandler>>()

  // Возвращает функцию отписки — удобно отдавать прямо из useEffect
  subscribe<N extends CommandName>(name: N, handler: Handler<N>): () => void {
    let handlers = this.handlers.get(name)
    if (!handlers) {
      handlers = new Set()
      this.handlers.set(name, handlers)
    }
    const anyHandler = handler as AnyHandler
    handlers.add(anyHandler)
    return () => {
      handlers.delete(anyHandler)
    }
  }

  // true, если команду кто-то обработал
  publish(command: VoiceCommand): boolean {
    const handlers = this.handlers.get(command.command)
    if (!handlers?.size) return false
    for (const handler of [...handlers]) handler(command)
    return true
  }
}

export const commandBus = new CommandBus()
