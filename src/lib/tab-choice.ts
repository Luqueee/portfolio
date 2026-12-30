import { useSyncExternalStore } from 'react'

const storageKey = 'code-tab'
const listeners = new Set<() => void>()
// Holds the choice when localStorage is blocked.
let memory: string | undefined

function read() {
  try {
    return memory ?? localStorage.getItem(storageKey) ?? ''
  } catch {
    return memory ?? ''
  }
}

export function chooseTab(name: string) {
  memory = name
  try {
    localStorage.setItem(storageKey, name)
  } catch {
    // The choice still holds for this visit.
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/**
 * The reader's tab, shared by every group. `undefined` while prerendering and
 * hydrating, so both render every variant; `''` once mounted with nothing chosen yet.
 */
export function useTabChoice() {
  return useSyncExternalStore<string | undefined>(subscribe, read, () => undefined)
}
