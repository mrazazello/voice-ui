import { makeAutoObservable } from 'mobx'
import { COMMANDS } from '../../../shared/commands'
import { commandBus } from '../../lib/commandBus'
import { notify } from '../../lib/notify'

export type DocumentDraft = { title: string; date: string; description: string }

const today = () => new Date().toISOString().slice(0, 10)
const emptyDraft = (): DocumentDraft => ({ title: '', date: today(), description: '' })

export class DocCreateViewModel {
  isOpen = false
  draft: DocumentDraft = emptyDraft()

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true })
  }

  get canSave() {
    return this.draft.title.trim().length > 0
  }

  open() {
    this.draft = emptyDraft()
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

  // Подписка на голосовые команды; возвращает функцию отписки
  subscribe() {
    const unsubscribers = [
      commandBus.subscribe(COMMANDS.createDocument, this.open),
      // Список документов открывается поверх — модалку закрываем
      commandBus.subscribe(COMMANDS.showDocuments, this.close),
    ]
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe())
  }
}
