import starLogoUrl from './assets/Star_logo.svg'
import { useInventory } from './hooks/useInventory'

function App() {
  const { supplies } = useInventory()

  return (
    <main className="min-h-dvh bg-cream px-6 py-[env(safe-area-inset-top)] text-ink-dark">
      <header className="mx-auto flex max-w-md items-center justify-between pt-6">
        <h1 className="text-3xl font-medium tracking-tight">Art Inventory</h1>
        <img className="h-8 w-8" src={starLogoUrl} alt="" />
      </header>
      <p className="mx-auto mt-8 max-w-md text-sm opacity-80">
        Oil pastels · {supplies.length} couleurs
      </p>
    </main>
  )
}

export default App
