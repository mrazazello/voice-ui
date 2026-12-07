type AnyCommand = { command: string }
type CommandOf<C extends AnyCommand, N extends C['command']> = Extract<C, { command: N }>

// Шина команд: публикатор не знает, кто подписан,
// а каждый компонент сам решает, на какие команды реагировать
export class CommandBus<C extends AnyCommand> {
  private handlers = new Map<C['command'], Set<(command: C) => void>>()
  private anyHandlers = new Set<(command: C) => void>()

  // Возвращает функцию отписки — удобно отдавать прямо из useEffect
  subscribe<N extends C['command']>(name: N, handler: (command: CommandOf<C, N>) => void): () => void {
    let handlers = this.handlers.get(name)
    if (!handlers) {
      handlers = new Set()
      this.handlers.set(name, handlers)
    }
    const anyHandler = handler as (command: C) => void
    handlers.add(anyHandler)
    return () => {
      handlers.delete(anyHandler)
    }
  }

  // Подписка на все команды — например, чтобы закрыть окно, когда пришла чужая команда
  subscribeAll(handler: (command: C) => void): () => void {
    this.anyHandlers.add(handler)
    return () => {
      this.anyHandlers.delete(handler)
    }
  }

  // true, если команду обработал подписчик именно на неё
  // (подписчики на все команды не считаются)
  publish(command: C): boolean {
    for (const handler of [...this.anyHandlers]) handler(command)
    const handlers = this.handlers.get(command.command)
    if (!handlers?.size) return false
    for (const handler of [...handlers]) handler(command)
    return true
  }
}
