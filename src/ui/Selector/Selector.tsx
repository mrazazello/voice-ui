import * as Select from '@radix-ui/react-select'
import { CheckIcon, ChevronIcon } from './icons'
import './Selector.css'

export type SelectorOption = { value: string; label: string }

type Props = {
  options: SelectorOption[]
  value: string | null
  onChange: (value: string | null) => void
  placeholder: string
  ariaLabel?: string
}

// Выпадающий список на Radix Select: данные и обработчики приходят только через пропсы
export function Selector({ options, value, onChange, placeholder, ariaLabel = placeholder }: Props) {
  return (
    <Select.Root value={value ?? ''} onValueChange={(next) => onChange(next || null)}>
      <Select.Trigger className="select-trigger" aria-label={ariaLabel}>
        <Select.Value placeholder={placeholder} />
        <Select.Icon className="select-icon">
          <ChevronIcon />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content className="select-content" position="popper" sideOffset={6}>
          <Select.Viewport className="select-viewport">
            {options.map((option) => (
              <Select.Item key={option.value} value={option.value} className="select-item">
                <Select.ItemText>{option.label}</Select.ItemText>
                <Select.ItemIndicator className="select-item-indicator">
                  <CheckIcon />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  )
}
