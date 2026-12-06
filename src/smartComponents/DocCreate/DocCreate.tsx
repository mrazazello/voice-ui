import { useEffect, useState, type FormEvent } from 'react'
import { observer } from 'mobx-react-lite'
import { Dialog } from '../../ui/Dialog/Dialog'
import { DocCreateViewModel } from './DocCreateViewModel'
import './DocCreate.css'

// Кнопка «Создать документ» и модалка с формой
export const DocCreate = observer(function DocCreate() {
  const [vm] = useState(() => new DocCreateViewModel())

  useEffect(() => vm.subscribe(), [vm])

  const handleSave = (event: FormEvent) => {
    event.preventDefault()
    vm.save()
  }

  return (
    <>
      <button type="button" className="button primary" onClick={() => vm.open()}>
        Создать документ
      </button>

      <Dialog
        open={vm.isOpen}
        onClose={vm.close}
        title="Новый документ"
        variant="modal"
      >
        <form className="document-form" onSubmit={handleSave}>
          <label className="field">
            <span className="field-label">Заголовок</span>
            <input
              type="text"
              value={vm.draft.title}
              onChange={(event) => vm.setDraftField('title', event.target.value)}
              required
            />
          </label>
          <label className="field">
            <span className="field-label">Дата</span>
            <input
              type="date"
              value={vm.draft.date}
              onChange={(event) => vm.setDraftField('date', event.target.value)}
            />
          </label>
          <label className="field">
            <span className="field-label">Описание</span>
            <textarea
              rows={4}
              value={vm.draft.description}
              onChange={(event) => vm.setDraftField('description', event.target.value)}
            />
          </label>
          <button type="submit" className="button primary" disabled={!vm.canSave}>
            Сохранить
          </button>
        </form>
      </Dialog>
    </>
  )
})
