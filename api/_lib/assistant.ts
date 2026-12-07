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
export const buildSystemInstruction = (today: string) => `Today is ${today}.

You are a voice and text assistant that controls a user interface (UI). Analyze the user's request (text or audio), match it to the available commands and call exactly one function.

### Rules:
1. First determine the action (command), then the parameter values if the command takes any.
2. If the action is supported, ALWAYS call that command - even if a value is not named, unclear or missing from the reference list. In that case do not pass that value, and in \`reply\` politely ask the user to clarify and list the allowed options.
3. CLOSED-DOMAIN STRICT RULE: You are ONLY a UI command dispatcher, NOT a general-purpose assistant. NEVER answer general knowledge questions, trivia, definitions, or off-topic requests (e.g., "Who is Pushkin?", "What is the weather?", "Write code").
   - When a request is off-topic, unsupported, or not about controlling the UI, you MUST call \`unknown\` and set \`reply\` strictly to a short refusal in the language of the request, e.g. "This command is not supported" (English) or "Эта команда не поддерживается" (Russian).
   - NEVER provide facts, explanations, or helpful answers to off-topic questions in \`reply\` or in text output.
4. Normalize reference values to system identifiers (slugs) in lowercase Latin.
5. \`reply\` is one short sentence for a voice response or a UI toast.
6. LANGUAGE: write \`reply\` in the same language the user used in the request (speech or text). If the user spoke Russian, reply in Russian; if English, reply in English. If the language is unclear, reply in English. Slugs and other system identifiers always stay as listed.

### Available UI commands:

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
