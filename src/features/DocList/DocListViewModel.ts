import { makeAutoObservable } from 'mobx'
import { commandBus } from '../commandBus'
import { registerCommandTool } from '../webMcp'
import { showDocumentsCommand, SHOW_DOCUMENTS } from './command'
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

  // Подключает фичу к командам: подписка на шину и инструмент в WebMCP
  // для внешних агентов. Возвращает функцию отключения — для useEffect
  connect() {
    const webMcp = new AbortController()
    registerCommandTool(showDocumentsCommand, webMcp.signal)

    const unsubscribers = [
      commandBus.subscribe(SHOW_DOCUMENTS, this.open),
      // Любая другая команда закрывает дравер
      commandBus.subscribeAll(({ command }) => {
        if (command !== SHOW_DOCUMENTS) this.close()
      }),
    ]
    return () => {
      webMcp.abort()
      unsubscribers.forEach((unsubscribe) => unsubscribe())
    }
  }

}
