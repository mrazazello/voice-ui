import { useEffect, useState } from 'react'
import { observer } from 'mobx-react-lite'
import { CloseButton, Dialog } from '../../ui/Dialog/Dialog'
import { DocListViewModel } from './DocListViewModel'
import './DocList.css'

const formatDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('ru-RU')

// Кнопка «Список документов» и дравер справа с таблицей
export const DocList = observer(function DocList() {
  const [vm] = useState(() => new DocListViewModel())

  useEffect(() => vm.subscribe(), [vm])

  return (
    <>
      <button type="button" className="button" onClick={vm.open}>
        Список документов
      </button>

      <Dialog
        open={vm.isOpen}
        onClose={vm.close}
        className="drawer"
        labelledBy="documents-title"
      >
        <header className="dialog-header">
          <h2 id="documents-title">Документы</h2>
          <CloseButton onClick={vm.close} />
        </header>
        <div className="table-scroll">
          <table className="documents-table">
            <thead>
              <tr>
                <th>Дата</th>
                <th>Заголовок</th>
                <th>Краткое описание</th>
              </tr>
            </thead>
            <tbody>
              {vm.documents.map((document) => (
                <tr key={document.id}>
                  <td className="nowrap">{formatDate(document.date)}</td>
                  <td>{document.title}</td>
                  <td>{document.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Dialog>
    </>
  )
})
