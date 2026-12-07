import { Toaster } from 'sonner'
import { DocCreate } from '../features/DocCreate/DocCreate'
import { DocList } from '../features/DocList/DocList'
import { LocationSelector } from '../features/LocationSelector/LocationSelector'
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
      <Toaster position="top-center" theme="system" richColors />
    </main>
  )
}

export default App
