import { useState } from 'react'

export const WELCOME_STORAGE_KEY = 'art-inventory:welcome-dismissed'

function readDismissed(): boolean {
  if (typeof window === 'undefined') return false
  return window.localStorage.getItem(WELCOME_STORAGE_KEY) === 'true'
}

export function useWelcomeScreen() {
  const [dismissed, setDismissed] = useState(readDismissed)

  const dismiss = () => {
    window.localStorage.setItem(WELCOME_STORAGE_KEY, 'true')
    setDismissed(true)
  }

  return { dismissed, dismiss }
}
