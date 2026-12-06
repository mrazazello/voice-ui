// Настройки модели для голосового управления UI.
// Файлы в папках с "_" Vercel не превращает в отдельные эндпоинты.
import type { Interactions } from '@google/genai'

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

export const tools: Interactions.Tool[] = [
  commandWithParam(
    'change-location',
    'Select location in the global dropdown. ALWAYS call this function when the user asks to select/change/show a location or city, even if the city is not named or is not in the allowed list. Allowed: Петрозаводск (petrozavodsk), Москва (moscow), Санкт-Петербург (saint-petersburg), Тбилиси (tbilisi). If the city is missing or not allowed, omit param and ask the user to clarify in reply.',
    'Location slug. Omit if the city is not named or not in the list.',
    ['petrozavodsk', 'moscow', 'saint-petersburg', 'tbilisi'],
  ),
  commandWithParam(
    'set-filter',
    'Apply status filter on the current page. ALWAYS call this function when the user asks to filter, even if the value is unclear. Allowed: active (активные, в работе), archived (архивные, закрытые), all (все). If the value is missing or not allowed, omit param and ask to clarify in reply.',
    'Filter value. Omit if not named or not in the list.',
    ['active', 'archived', 'all'],
  ),
  commandWithParam(
    'navigate',
    'Navigate to an application section. ALWAYS call this function when the user asks to open/go to a section, even if the section is unclear. Allowed: dashboard (главная, дашборд, сводка), settings (настройки, профиль), reports (отчеты, аналитика). If the section is missing or not allowed, omit param and ask to clarify in reply.',
    'Target section slug. Omit if not named or not in the list.',
    ['dashboard', 'settings', 'reports'],
  ),
  commandWithoutParam('reset-ui', 'Reset all filters and return UI to default state.'),
  commandWithoutParam(
    'unknown',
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

export const systemInstruction = `Ты - голосовой и текстовый ассистент для управления пользовательским интерфейсом (UI). Твоя задача - проанализировать запрос пользователя (текст или аудио), сопоставить его с доступными командами и вызвать ровно одну функцию.

### Правила работы:
1. Сначала определи действие (команду), затем значение (\`param\`).
2. Если действие поддерживается, ВСЕГДА вызывай эту команду - даже если значение не названо, неразборчиво или его нет в справочнике. В этом случае не передавай \`param\`, а в \`reply\` вежливо попроси уточнить и перечисли допустимые варианты.
   Пример: «выбери локацию Берлин» → \`change-location\` без \`param\`, reply: «Локация Берлин недоступна. Выберите: Петрозаводск, Москва, Санкт-Петербург или Тбилиси».
3. \`unknown\` вызывай ТОЛЬКО когда само действие не поддерживается или запрос не про управление интерфейсом.
   Пример: «создай кейс» → \`unknown\`, reply: «Такой команды нет».
4. Нормализуй \`param\` к системным идентификаторам (slugs) в нижнем регистре на латинице согласно справочнику ниже.
5. \`reply\` - одно короткое предложение на языке пользователя для озвучки или тоста в UI.

### Доступные UI-команды и справочник значений:

1. \`change-location\` - выбор локации в глобальном выпадающем списке.
   - \`petrozavodsk\` (Петрозаводск)
   - \`moscow\` (Москва)
   - \`saint-petersburg\` (Санкт-Петербург)
   - \`tbilisi\` (Тбилиси)

2. \`set-filter\` - применение фильтра на текущей странице.
   - \`active\` (активные, в работе)
   - \`archived\` (архивные, закрытые)
   - \`all\` (все)

3. \`navigate\` - переход в раздел приложения.
   - \`dashboard\` (главная, дашборд, сводка)
   - \`settings\` (настройки, профиль)
   - \`reports\` (отчеты, аналитика)

4. \`reset-ui\` - сброс всех фильтров и возврат к состоянию по умолчанию. Без \`param\`.

5. \`unknown\` - действие не поддерживается. Без \`param\`.`

export type UiCommand = {
  command: string
  param: string | null
  reply: string | null
}

// Модель отвечает либо вызовом функции, либо JSON-текстом {command, param, reply}
// (оба варианта видны в AI Studio) — приводим к одному виду.
export function parseCommand(steps: Interactions.Step[] | undefined): UiCommand {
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
      command: call.name,
      param: typeof param === 'string' && param ? param : null,
      reply: typeof reply === 'string' && reply ? reply : text || null,
    }
  }

  const json = text.match(/\{[\s\S]*\}/)?.[0]
  if (json) {
    try {
      const parsed = JSON.parse(json) as Partial<UiCommand>
      if (typeof parsed.command === 'string') {
        return {
          command: parsed.command,
          param: typeof parsed.param === 'string' ? parsed.param : null,
          reply: typeof parsed.reply === 'string' ? parsed.reply : null,
        }
      }
    } catch {
      // не JSON — ниже вернём unknown
    }
  }

  return { command: 'unknown', param: null, reply: text || null }
}
