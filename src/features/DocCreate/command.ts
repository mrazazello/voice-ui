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
    'Open the "create document" modal and prefill the form. Call when the user asks to create/add/write a new document (создай документ, новый документ, добавь документ). Fill only the fields the user actually dictated, omit the rest.',
  parameters: {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        description: 'Document title, if the user named it (заголовок, название). Start with a capital letter.',
      },
      date: {
        type: 'string',
        description:
          'Document date in YYYY-MM-DD, if the user named it. Resolve relative dates (сегодня, завтра, в пятницу, 5 декабря) using the current date from the system instruction.',
      },
      description: {
        type: 'string',
        description: 'Document description, if the user dictated it (описание, текст). Start with a capital letter.',
      },
    },
    propertyOrdering: ['title', 'date', 'description'],
  },
  instruction: `\`create-document\` - открыть окно создания документа и заполнить форму («создай документ»).
   Необязательные параметры - передавай только те, что пользователь назвал:
   - \`title\` - заголовок;
   - \`date\` - дата в формате YYYY-MM-DD; относительные даты («завтра», «в пятницу») вычисляй от сегодняшней;
   - \`description\` - описание.
   Пример: «создай документ отчёт за ноябрь на завтра, описание итоги месяца» → \`create-document\` с title «Отчёт за ноябрь», date завтрашнего дня, description «Итоги месяца».`,
  parse: (args) => ({
    command: CREATE_DOCUMENT,
    title: nonEmptyString(args.title),
    date: isIsoDate(args.date) ? args.date : null,
    description: nonEmptyString(args.description),
  }),
}
