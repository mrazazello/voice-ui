// Настройки модели для голосового управления UI.
// Файлы в папках с "_" Vercel не превращает в отдельные эндпоинты.
import type { Interactions } from '@google/genai'
import { COMMANDS, toVoiceCommand, type VoiceCommandResponse } from '../../shared/commands.js'
import { LOCATIONS } from '../../shared/locations.js'

export const MODEL = 'models/gemini-3.5-flash-lite'

const REPLY_DESCRIPTION =
  'Short reply to the user in their language (one sentence for a toast or voice): confirm the action, or ask to clarify when param is missing.'

// Команда с необязательным param: если команда понятна, а значение не названо
// или его нет в справочнике, модель всё равно вызывает команду, но без param.
const commandWithParam = (
  name: string,
  description: string,
  paramDescription: string,
  values: string[],
): Interactions.Tool => ({
  name,
  type: 'function',
  description,
  parameters: {
    type: 'object',
    properties: {
      param: { type: 'string', description: paramDescription, enum: values },
      reply: { type: 'string', description: REPLY_DESCRIPTION },
    },
    required: ['reply'],
    propertyOrdering: ['param', 'reply'],
  },
})

const commandWithoutParam = (name: string, description: string): Interactions.Tool => ({
  name,
  type: 'function',
  description,
  parameters: {
    type: 'object',
    properties: { reply: { type: 'string', description: REPLY_DESCRIPTION } },
    required: ['reply'],
  },
})

const locationList = LOCATIONS.map(({ slug, name }) => `${name} (${slug})`).join(', ')

export const tools: Interactions.Tool[] = [
  commandWithParam(
    COMMANDS.changeLocation,
    `Select location in the global dropdown. ALWAYS call this function when the user asks to select/change/show a location or city, even if the city is not named or is not in the allowed list. Allowed: ${locationList}. If the city is missing or not allowed, omit param and ask the user to clarify in reply.`,
    'Location slug. Omit if the city is not named or not in the list.',
    LOCATIONS.map(({ slug }) => slug),
  ),
  commandWithoutParam(
    COMMANDS.createDocument,
    'Open the "create document" modal. Call when the user asks to create/add/write a new document (создай документ, новый документ, добавь документ).',
  ),
  commandWithoutParam(
    COMMANDS.showDocuments,
    'Open the drawer with the list of documents. Call when the user asks to show/open/view documents (посмотри документы, покажи документы, список документов).',
  ),
  commandWithoutParam(
    COMMANDS.unknown,
    'Call ONLY when the requested action itself is not one of the supported commands (for example "создай кейс", "удали пользователя") or the request is not about controlling the UI. Do NOT call it when the action is supported but its value is missing or unknown - call that command without param instead.',
  ),
]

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

const locationLines = LOCATIONS.map(({ slug, name }) => `   - \`${slug}\` (${name})`).join('\n')

export const systemInstruction = `Ты - голосовой и текстовый ассистент для управления пользовательским интерфейсом (UI). Твоя задача - проанализировать запрос пользователя (текст или аудио), сопоставить его с доступными командами и вызвать ровно одну функцию.

### Правила работы:
1. Сначала определи действие (команду), затем значение (\`param\`), если команда его принимает.
2. Если действие поддерживается, ВСЕГДА вызывай эту команду - даже если значение не названо, неразборчиво или его нет в справочнике. В этом случае не передавай \`param\`, а в \`reply\` вежливо попроси уточнить и перечисли допустимые варианты.
   Пример: «выбери локацию Берлин» → \`change-location\` без \`param\`, reply: «Локация Берлин недоступна, выберите город из списка».
3. \`unknown\` вызывай ТОЛЬКО когда само действие не поддерживается или запрос не про управление интерфейсом.
   Пример: «создай кейс» → \`unknown\`, reply: «Такой команды нет».
4. Нормализуй \`param\` к системным идентификаторам (slugs) в нижнем регистре на латинице согласно справочнику ниже.
5. \`reply\` - одно короткое предложение на языке пользователя для озвучки или тоста в UI.

### Доступные UI-команды:

1. \`change-location\` - выбор локации в выпадающем списке («выбери локацию …»).
   Допустимые значения \`param\`:
${locationLines}

2. \`create-document\` - открыть окно создания документа («создай документ»). Без \`param\`.

3. \`show-documents\` - открыть список документов («посмотри документы»). Без \`param\`.

4. \`unknown\` - действие не поддерживается. Без \`param\`.`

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
    const { param, reply } = call.arguments ?? {}
    return {
      ...toVoiceCommand(call.name, param),
      reply: typeof reply === 'string' && reply ? reply : text || null,
    }
  }

  const json = text.match(/\{[\s\S]*\}/)?.[0]
  if (json) {
    try {
      const parsed = JSON.parse(json) as { command?: unknown; param?: unknown; reply?: unknown }
      if (typeof parsed.command === 'string') {
        return {
          ...toVoiceCommand(parsed.command, parsed.param),
          reply: typeof parsed.reply === 'string' ? parsed.reply : null,
        }
      }
    } catch {
      // не JSON — ниже вернём unknown
    }
  }

  return { command: COMMANDS.unknown, reply: text || null }
}
