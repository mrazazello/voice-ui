import { makeAutoObservable } from 'mobx'
import { toIsoDate } from '../../../shared/dates'
import { notify } from '../../lib/notify'
import { commandBus } from '../commandBus'
import { registerCommandTool } from '../webMcp'
import { createDocumentCommand, CREATE_DOCUMENT } from './command'

export type DocumentDraft = { title: string; date: string; description: string }

const emptyDraft = (): DocumentDraft => ({ title: '', date: toIsoDate(new Date()), description: '' })

type DraftPrefill = { [K in keyof DocumentDraft]?: string | null }

export class DocCreateViewModel {
  isOpen = false
  draft: DocumentDraft = emptyDraft()

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true })
  }

  get canSave() {
    return this.draft.title.trim().length > 0
  }

  // prefill — поля из голосовой команды; незаданные остаются по умолчанию
  open(prefill: DraftPrefill = {}) {
    const draft = emptyDraft()
    if (prefill.title) draft.title = prefill.title
    if (prefill.date) draft.date = prefill.date
    if (prefill.description) draft.description = prefill.description
    this.draft = draft
    this.isOpen = true
  }

  close() {
    this.isOpen = false
  }

  setDraftField(field: keyof DocumentDraft, value: string) {
    this.draft[field] = value
  }

  // Документ никуда не сохраняется — только закрываем модалку
  save() {
    if (!this.canSave) return
    notify.success(`Документ «${this.draft.title.trim()}» сохранён`)
    this.isOpen = false
  }

  // Подключает фичу к командам: подписка на шину и инструмент в WebMCP
  // для внешних агентов. Возвращает функцию отключения — для useEffect
  connect() {
    const webMcp = new AbortController()
    registerCommandTool(createDocumentCommand, webMcp.signal)

    const unsubscribers = [
      commandBus.subscribe(CREATE_DOCUMENT, ({ title, date, description }) =>
        this.open({ title, date, description }),
      ),
      // Любая другая команда закрывает модалку
      commandBus.subscribeAll(({ command }) => {
        if (command !== CREATE_DOCUMENT) this.close()
      }),
    ]
    return () => {
      webMcp.abort()
      unsubscribers.forEach((unsubscribe) => unsubscribe())
    }
  }

}
