import { makeAutoObservable } from 'mobx'
import { commandBus } from '../commandBus'
import { CHANGE_LOCATION } from './command'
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

  // Подписка на голосовые команды; возвращает функцию отписки
  subscribe() {
    return commandBus.subscribe(CHANGE_LOCATION, ({ param }) => {
      // Без города выбирать нечего — пользователя уже попросили уточнить
      if (param) this.setLocation(param)
    })
  }
}
