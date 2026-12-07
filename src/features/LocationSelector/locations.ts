// Справочник локаций фичи: им пользуются и дропдаун, и описание команды для модели
export type Location = { slug: string; name: string }

export const LOCATIONS = [
  { slug: 'petrozavodsk', name: 'Petrozavodsk' },
  { slug: 'moscow', name: 'Moscow' },
  { slug: 'saint-petersburg', name: 'Saint Petersburg' },
  { slug: 'tbilisi', name: 'Tbilisi' },
  { slug: 'kazan', name: 'Kazan' },
  { slug: 'novosibirsk', name: 'Novosibirsk' },
  { slug: 'yekaterinburg', name: 'Yekaterinburg' },
  { slug: 'kaliningrad', name: 'Kaliningrad' },
  { slug: 'sochi', name: 'Sochi' },
  { slug: 'murmansk', name: 'Murmansk' },
] as const satisfies readonly Location[]

export type LocationSlug = (typeof LOCATIONS)[number]['slug']

export const isLocationSlug = (value: unknown): value is LocationSlug =>
  LOCATIONS.some((location) => location.slug === value)
