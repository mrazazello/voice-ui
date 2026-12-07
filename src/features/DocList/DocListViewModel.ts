import { makeAutoObservable } from 'mobx'
import { commandBus } from '../commandBus'
import { SHOW_DOCUMENTS } from './command'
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
      commandBus.subscribe(SHOW_DOCUMENTS, this.open),
      // Любая другая команда закрывает дравер
      commandBus.subscribeAll(({ command }) => {
        if (command !== SHOW_DOCUMENTS) this.close()
      }),
    ]
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe())
  }
}
