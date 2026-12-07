// Голосовая команда фичи. Файл без React/MobX — его импортирует и API
import type { CommandDefinition } from '../../../shared/command.js'
import { isLocationSlug, LOCATIONS, type LocationSlug } from './locations.js'

export const CHANGE_LOCATION = 'change-location'

export type ChangeLocationCommand = {
  command: typeof CHANGE_LOCATION
  param: LocationSlug | null
}

const locationList = LOCATIONS.map(({ slug, name }) => `${name} (${slug})`).join(', ')
const locationLines = LOCATIONS.map(({ slug, name }) => `   - \`${slug}\` (${name})`).join('\n')

export const changeLocationCommand: CommandDefinition<ChangeLocationCommand> = {
  name: CHANGE_LOCATION,
  description: `Select location in the global dropdown. ALWAYS call this function when the user asks to select/change/show a location or city (in any language, e.g. "select location", "выбери локацию"), even if the city is not named or is not in the allowed list. Allowed: ${locationList}. If the city is missing or not allowed, omit param and ask the user to clarify in reply.`,
  parameters: {
    type: 'object',
    properties: {
      param: {
        type: 'string',
        description: 'Location slug. Omit if the city is not named or not in the list.',
        enum: LOCATIONS.map(({ slug }) => slug),
      },
    },
    propertyOrdering: ['param'],
  },
  instruction: `\`change-location\` - select a location in the dropdown ("select location …").
   Allowed \`param\` values (lowercase Latin slug); the user may name the city in any language:
${locationLines}
   Example: "select location Berlin" → \`change-location\` without \`param\`, reply: "Berlin is not available, please choose a city from the list."`,
  parse: (args) => ({
    command: CHANGE_LOCATION,
    param: isLocationSlug(args.param) ? args.param : null,
  }),
  needsClarification: (command) => command.param === null,
}
