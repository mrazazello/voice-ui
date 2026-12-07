// Голосовая команда фичи. Файл без React/MobX — его импортирует и API
import { nonEmptyString, type CommandDefinition } from '../../../shared/command.js'
import { isIsoDate } from '../../../shared/dates.js'

export const CREATE_DOCUMENT = 'create-document'

export type CreateDocumentCommand = {
  command: typeof CREATE_DOCUMENT
  // Поля, которые пользователь продиктовал; null — не назвал
  title: string | null
  date: string | null // YYYY-MM-DD
  description: string | null
}

export const createDocumentCommand: CommandDefinition<CreateDocumentCommand> = {
  name: CREATE_DOCUMENT,
  description:
    'Open the "create document" modal and prefill the form. Call when the user asks to create/add/write a new document in any language (e.g. "create a document", "создай документ", "новый документ"). Fill only the fields the user actually dictated, omit the rest.',
  parameters: {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        description: 'Document title, if the user named it (title, name; заголовок, название). Start with a capital letter.',
      },
      date: {
        type: 'string',
        description:
          'Document date in YYYY-MM-DD, if the user named it. Resolve relative dates (today, tomorrow, on Friday, December 5; сегодня, завтра, в пятницу) using the current date from the system instruction.',
      },
      description: {
        type: 'string',
        description: 'Document description, if the user dictated it (description, text; описание, текст). Start with a capital letter.',
      },
    },
    propertyOrdering: ['title', 'date', 'description'],
  },
  instruction: `\`create-document\` - open the create-document window and prefill the form ("create a document").
   Optional parameters - pass only the ones the user actually named:
   - \`title\` - title;
   - \`date\` - date in YYYY-MM-DD; resolve relative dates ("tomorrow", "on Friday") from today's date;
   - \`description\` - description.
   Keep \`title\` and \`description\` in the language the user dictated them in.
   Example: "create a document November report for tomorrow, description monthly results" → \`create-document\` with title "November report", date of tomorrow, description "Monthly results".`,
  parse: (args) => ({
    command: CREATE_DOCUMENT,
    title: nonEmptyString(args.title),
    date: isIsoDate(args.date) ? args.date : null,
    description: nonEmptyString(args.description),
  }),
}
