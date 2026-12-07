import { CommandBus } from '../lib/commandBus'
import type { VoiceCommand } from './commands'

// Шина голосовых команд приложения
export const commandBus = new CommandBus<VoiceCommand>()
