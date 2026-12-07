import { useEffect, useState } from 'react'
import { observer } from 'mobx-react-lite'
import { Dialog } from '../../ui/Dialog/Dialog'
import { DocListViewModel } from './DocListViewModel'
import './DocList.css'

const formatDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB')

// Кнопка «Список документов» и дравер справа с таблицей
export const DocList = observer(function DocList() {
  const [vm] = useState(() => new DocListViewModel())

  useEffect(() => vm.connect(), [vm])

  return (
    <>
      <button type="button" className="button" onClick={vm.open}>
        Document list
      </button>

      <Dialog
        open={vm.isOpen}
        onClose={vm.close}
        title="Documents"
        variant="drawer"
      >
        <div className="table-scroll">
          <table className="documents-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Title</th>
                <th>Summary</th>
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
