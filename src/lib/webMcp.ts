// Тонкая обёртка над WebMCP (document.modelContext): даёт внешним агентам в браузере
// вызывать инструменты страницы. API экспериментальный (Chrome, origin trial),
// поэтому всё под проверкой наличия — без него приложение работает как обычно.
// https://developer.chrome.com/docs/ai/webmcp/imperative-api

export type WebMcpTool = {
  name: string
  description: string
  inputSchema: Record<string, unknown>
  execute: (input: unknown, options: { signal?: AbortSignal }) => unknown
  annotations?: {
    readOnlyHint?: boolean
    consequentialHint?: boolean
    untrustedContentHint?: boolean
  }
}

type ModelContext = {
  registerTool: (tool: WebMcpTool, options?: { signal?: AbortSignal }) => unknown
}

const getModelContext = () =>
  (document as Document & { modelContext?: ModelContext }).modelContext

export const isWebMcpSupported = () => typeof getModelContext()?.registerTool === 'function'

// Регистрирует инструмент; снимается вызовом abort() у signal
export function registerWebMcpTool(tool: WebMcpTool, signal: AbortSignal) {
  const modelContext = getModelContext()
  if (!modelContext?.registerTool) return
  try {
    // В новых версиях Chrome registerTool возвращает Promise
    Promise.resolve(modelContext.registerTool(tool, { signal })).catch((error) => {
      if (!signal.aborted) console.warn(`WebMCP: не удалось зарегистрировать ${tool.name}`, error)
    })
  } catch (error) {
    console.warn(`WebMCP: не удалось зарегистрировать ${tool.name}`, error)
  }
}
