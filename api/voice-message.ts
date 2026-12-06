// Vercel Function: POST /api/voice-message
// Принимает multipart/form-data (нужно хотя бы одно из полей):
//   audio — запись голоса, фронт присылает WAV (моно, 16 кГц, 16 бит)
//   text  — текст из поля ввода

// Лимит тела запроса у Vercel Functions — 4.5 МБ
const MAX_AUDIO_SIZE = 4 * 1024 * 1024

const json = (body: unknown, status = 200) => Response.json(body, { status })

export async function POST(request: Request) {
  const contentType = request.headers.get('content-type') ?? ''
  if (!contentType.startsWith('multipart/form-data')) {
    return json({ error: 'Ожидается multipart/form-data' }, 415)
  }

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return json({ error: 'Не удалось разобрать тело запроса' }, 400)
  }

  const audio = form.get('audio')
  const text = form.get('text')
  const message = typeof text === 'string' ? text.trim() : ''

  if (audio !== null) {
    if (!(audio instanceof File)) {
      return json({ error: 'Поле audio должно быть файлом' }, 400)
    }
    if (!audio.type.startsWith('audio/')) {
      return json({ error: `Неподдерживаемый тип файла: ${audio.type || 'не указан'}` }, 415)
    }
    if (audio.size === 0) {
      return json({ error: 'Пустой аудиофайл' }, 400)
    }
    if (audio.size > MAX_AUDIO_SIZE) {
      return json({ error: 'Аудиофайл слишком большой' }, 413)
    }
  } else if (!message) {
    return json({ error: 'Нужно передать audio или text' }, 400)
  }

  // TODO: отправка в модель Google, например как inlineData:
  //   { mimeType: audio.type, data: Buffer.from(await audio.arrayBuffer()).toString('base64') }
  const audioBuffer = audio ? Buffer.from(await audio.arrayBuffer()) : null

  return json({
    ok: true,
    audio: audio && audioBuffer ? { name: audio.name, type: audio.type, size: audioBuffer.byteLength } : null,
    text: message,
  })
}
