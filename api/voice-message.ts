// Vercel Function: POST /api/voice-message
// Принимает multipart/form-data (нужно хотя бы одно из полей):
//   audio — запись голоса, фронт присылает WAV (моно, 16 кГц, 16 бит)
//   text  — текст из поля ввода
//   today — текущая дата пользователя (YYYY-MM-DD) для относительных дат, необязательно
// Отвечает командой для UI: { command, param, reply }
import { GoogleGenAI } from '@google/genai'
import type { Interactions } from '@google/genai'
import {
  MODEL,
  buildSystemInstruction,
  generationConfig,
  parseCommand,
  safetySettings,
  tools,
} from './_lib/assistant.js'
import { isIsoDate, toIsoDate } from '../shared/dates.js'

// Лимит тела запроса у Vercel Functions — 4.5 МБ
const MAX_AUDIO_SIZE = 4 * 1024 * 1024

const json = (body: unknown, status = 200) => Response.json(body, { status })

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return json({ error: 'GEMINI_API_KEY is not set on the server' }, 500)
  }

  const contentType = request.headers.get('content-type') ?? ''
  if (!contentType.startsWith('multipart/form-data')) {
    return json({ error: 'Expected multipart/form-data' }, 415)
  }

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return json({ error: 'Failed to parse the request body' }, 400)
  }

  const audio = form.get('audio')
  const text = form.get('text')
  const message = typeof text === 'string' ? text.trim() : ''
  const clientToday = form.get('today')
  const today = isIsoDate(clientToday) ? clientToday : toIsoDate(new Date())

  if (audio !== null) {
    if (!(audio instanceof File)) {
      return json({ error: 'The audio field must be a file' }, 400)
    }
    if (!audio.type.startsWith('audio/')) {
      return json({ error: `Unsupported file type: ${audio.type || 'not specified'}` }, 415)
    }
    if (audio.size === 0) {
      return json({ error: 'Empty audio file' }, 400)
    }
    if (audio.size > MAX_AUDIO_SIZE) {
      return json({ error: 'Audio file is too large' }, 413)
    }
  } else if (!message) {
    return json({ error: 'Either audio or text is required' }, 400)
  }

  const content: Interactions.Content[] = []
  if (audio) {
    content.push({
      type: 'audio',
      mime_type: audio.type,
      data: Buffer.from(await audio.arrayBuffer()).toString('base64'),
    })
  }
  if (message) {
    content.push({ type: 'text', text: message })
  }

  try {
    const ai = new GoogleGenAI({ apiKey })
    const interaction = await ai.interactions.create({
      model: MODEL,
      // В API v1 содержимое запроса передаётся шагом user_input
      input: [{ type: 'user_input', content }],
      system_instruction: buildSystemInstruction(today),
      tools,
      safety_settings: safetySettings,
      generation_config: generationConfig,
    })

    return json(parseCommand(interaction.steps))
  } catch (error) {
    console.error('Gemini request failed:', error)
    return json({ error: 'Failed to get a response from the model' }, 502)
  }
}
