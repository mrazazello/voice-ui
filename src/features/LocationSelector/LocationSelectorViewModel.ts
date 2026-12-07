import { makeAutoObservable } from 'mobx'
import { commandBus } from '../commandBus'
import { registerCommandTool } from '../webMcp'
import { changeLocationCommand, CHANGE_LOCATION } from './command'
import { isLocationSlug, LOCATIONS, type LocationSlug } from './locations'

export class LocationSelectorViewModel {
  location: LocationSlug | null = null

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true })
  }

  get options() {
    return LOCATIONS.map(({ slug, name }) => ({ value: slug, label: name }))
  }

  setLocation(slug: string | null) {
    this.location = isLocationSlug(slug) ? slug : null
  }

  // Подключает фичу к командам: подписка на шину и инструмент в WebMCP
  // для внешних агентов. Возвращает функцию отключения — для useEffect
  connect() {
    const webMcp = new AbortController()
    registerCommandTool(changeLocationCommand, webMcp.signal)

    const unsubscribers = [
      commandBus.subscribe(CHANGE_LOCATION, ({ param }) => {
        // Без города выбирать нечего — пользователя уже попросили уточнить
        if (param) this.setLocation(param)
      }),
    ]
    return () => {
      webMcp.abort()
      unsubscribers.forEach((unsubscribe) => unsubscribe())
    }
  }

}
