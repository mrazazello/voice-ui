// Голосовая команда фичи. Файл без React/MobX — его импортирует и API
import type { CommandDefinition } from '../../../shared/command.js'

export const SHOW_DOCUMENTS = 'show-documents'

export type ShowDocumentsCommand = { command: typeof SHOW_DOCUMENTS }

export const showDocumentsCommand: CommandDefinition<ShowDocumentsCommand> = {
  name: SHOW_DOCUMENTS,
  description:
    'Open the drawer with the list of documents. Call when the user asks to show/open/view documents in any language (e.g. "show documents", "посмотри документы", "список документов").',
  parameters: { type: 'object', properties: {} },
  instruction: '`show-documents` - open the document list ("show documents"). No parameters.',
  parse: () => ({ command: SHOW_DOCUMENTS }),
}
