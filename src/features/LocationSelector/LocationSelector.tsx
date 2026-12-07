import { useEffect, useState } from 'react'
import { observer } from 'mobx-react-lite'
import { Selector } from '../../ui/Selector/Selector'
import { LocationSelectorViewModel } from './LocationSelectorViewModel'

// Выбор локации: список и выбранное значение берёт из своей вьюмодели
export const LocationSelector = observer(function LocationSelector() {
  const [vm] = useState(() => new LocationSelectorViewModel())

  useEffect(() => vm.connect(), [vm])

  return (
    <Selector
      options={vm.options}
      value={vm.location}
      onChange={vm.setLocation}
      placeholder="Выберите локацию"
    />
  )
})
