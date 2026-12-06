import { makeAutoObservable } from 'mobx'
import { COMMANDS } from '../../../shared/commands'
import { commandBus } from '../../lib/commandBus'
import { MOCK_DOCUMENTS, type MockDocument } from './mockDocuments'

export class DocListViewModel {
  isOpen = false
  documents: MockDocument[] = MOCK_DOCUMENTS

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true })
  }

  open() {
    this.isOpen = true
  }

  close() {
    this.isOpen = false
  }

  // Подписка на голосовые команды; возвращает функцию отписки
  subscribe() {
    const unsubscribers = [
      commandBus.subscribe(COMMANDS.showDocuments, this.open),
      // Создание документа открывается поверх — дравер закрываем
      commandBus.subscribe(COMMANDS.createDocument, this.close),
    ]
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe())
  }
}
