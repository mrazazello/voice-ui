// Настройки модели для голосового управления UI.
// Файлы в папках с "_" Vercel не превращает в отдельные эндпоинты.
import type { Interactions } from '@google/genai'
import {
  COMMAND_DEFINITIONS,
  toVoiceCommand,
  UNKNOWN,
  type VoiceCommandResponse,
} from '../../src/features/commands.js'

export const MODEL = 'models/gemini-3.5-flash-lite'

const REPLY_DESCRIPTION =
  'Short reply to the user in their language (one sentence for a toast or voice): confirm the action, or ask to clarify when a value is missing.'

// Функции для модели собираются из описаний команд фич (src/features/*/command.ts);
// у каждой есть обязательный reply — фраза для пользователя
export const tools: Interactions.Tool[] = COMMAND_DEFINITIONS.map(
  ({ name, description, parameters }) => ({
    name,
    type: 'function',
    description,
    parameters: {
      ...parameters,
      properties: {
        ...parameters.properties,
        reply: { type: 'string', description: REPLY_DESCRIPTION },
      },
      required: [...(parameters.required ?? []), 'reply'],
      propertyOrdering: [...(parameters.propertyOrdering ?? []), 'reply'],
    },
  }),
)

// В SDK у Interactions API поля в snake_case: type вместо category, значения в нижнем регистре
export const safetySettings: Interactions.CreateModelInteractionParamsNonStreaming['safety_settings'] = [
  { type: 'harassment', threshold: 'block_low_and_above' },
  { type: 'hate_speech', threshold: 'block_low_and_above' },
  { type: 'sexually_explicit', threshold: 'block_low_and_above' },
  { type: 'dangerous_content', threshold: 'block_low_and_above' },
]

export const generationConfig: Interactions.CreateModelInteractionParamsNonStreaming['generation_config'] = {
  max_output_tokens: 1024,
  temperature: 0.2,
  thinking_level: 'minimal',
  // Модель всегда должна выбрать одну из команд, а не отвечать текстом
  tool_choice: 'any',
}

const commandSections = COMMAND_DEFINITIONS.map(
  ({ instruction }, index) => `${index + 1}. ${instruction}`,
).join('\n\n')

// today — текущая дата пользователя (YYYY-MM-DD), нужна для «завтра», «в пятницу» и т.п.
export const buildSystemInstruction = (today: string) => `Сегодня ${today}.

Ты - голосовой и текстовый ассистент для управления пользовательским интерфейсом (UI). Твоя задача - проанализировать запрос пользователя (текст или аудио), сопоставить его с доступными командами и вызвать ровно одну функцию.

### Правила работы:
1. Сначала определи действие (команду), затем значения параметров, если команда их принимает.
2. Если действие поддерживается, ВСЕГДА вызывай эту команду - даже если значение не названо, неразборчиво или его нет в справочнике. В этом случае не передавай это значение, а в \`reply\` вежливо попроси уточнить и перечисли допустимые варианты.
3. \`unknown\` вызывай ТОЛЬКО когда само действие не поддерживается или запрос не про управление интерфейсом.
   Пример: «создай кейс» → \`unknown\`, reply: «Такой команды нет».
4. Нормализуй значения из справочников к системным идентификаторам (slugs) в нижнем регистре на латинице.
5. \`reply\` - одно короткое предложение на языке пользователя для озвучки или тоста в UI.

### Доступные UI-команды:

${commandSections}`

// Модель отвечает либо вызовом функции, либо JSON-текстом {command, param, reply}
// (оба варианта видны в AI Studio) — приводим к одной из известных команд.
export function parseCommand(steps: Interactions.Step[] | undefined): VoiceCommandResponse {
  const allSteps = steps ?? []

  const text = allSteps
    .flatMap((step) => (step.type === 'model_output' ? (step.content ?? []) : []))
    .flatMap((content) => (content.type === 'text' ? [content.text] : []))
    .join('')
    .trim()

  const call = allSteps.find((step) => step.type === 'function_call')
  if (call?.type === 'function_call') {
    const args = call.arguments ?? {}
    return {
      ...toVoiceCommand(call.name, args),
      reply: typeof args.reply === 'string' && args.reply ? args.reply : text || null,
    }
  }

  const json = text.match(/\{[\s\S]*\}/)?.[0]
  if (json) {
    try {
      const parsed = JSON.parse(json) as Record<string, unknown>
      if (typeof parsed.command === 'string') {
        return {
          ...toVoiceCommand(parsed.command, parsed),
          reply: typeof parsed.reply === 'string' ? parsed.reply : null,
        }
      }
    } catch {
      // не JSON — ниже вернём unknown
    }
  }

  return { command: UNKNOWN, reply: text || null }
}
