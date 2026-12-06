import { Toaster } from 'sonner'
import { DocCreate } from '../smartComponents/DocCreate/DocCreate'
import { DocList } from '../smartComponents/DocList/DocList'
import { LocationSelector } from '../smartComponents/LocationSelector/LocationSelector'
import { VoiceInput } from './VoiceInput/VoiceInput'
import './App.css'

function App() {
  return (
    <main className="app">
      <section className="controls" aria-label="Интерфейс">
        <LocationSelector />
        <DocCreate />
        <DocList />
      </section>
      <hr className="divider" />
      <VoiceInput />
      <Toaster position="top-center" theme="system" richColors closeButton />
    </main>
  )
}

export default App
