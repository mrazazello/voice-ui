// Общий справочник локаций: им пользуются и фронт (дропдаун), и API (команды модели)
export type Location = { slug: string; name: string }

export const LOCATIONS = [
  { slug: 'petrozavodsk', name: 'Петрозаводск' },
  { slug: 'moscow', name: 'Москва' },
  { slug: 'saint-petersburg', name: 'Санкт-Петербург' },
  { slug: 'tbilisi', name: 'Тбилиси' },
  { slug: 'kazan', name: 'Казань' },
  { slug: 'novosibirsk', name: 'Новосибирск' },
  { slug: 'yekaterinburg', name: 'Екатеринбург' },
  { slug: 'kaliningrad', name: 'Калининград' },
  { slug: 'sochi', name: 'Сочи' },
  { slug: 'murmansk', name: 'Мурманск' },
] as const satisfies readonly Location[]

export type LocationSlug = (typeof LOCATIONS)[number]['slug']

export const isLocationSlug = (value: unknown): value is LocationSlug =>
  LOCATIONS.some((location) => location.slug === value)
