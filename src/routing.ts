import { useSyncExternalStore } from 'react'

const subscribe = (notify: () => void) => {
  window.addEventListener('hashchange', notify)
  return () => window.removeEventListener('hashchange', notify)
}

export function useRoute() {
  const hash = useSyncExternalStore(subscribe, () => location.hash)
  const [view, search] = hash.slice(1).split('?')
  return { view: view || 'incident', query: new URLSearchParams(search) }
}

export function setQuery(changes: Record<string, string | undefined>, replace = false) {
  const [view, search] = location.hash.slice(1).split('?')
  const params = new URLSearchParams(search)
  for (const [key, value] of Object.entries(changes)) {
    if (value) params.set(key, value)
    else params.delete(key)
  }
  const target = '#' + (view || 'incident') + (params.size ? '?' + params : '')
  if (replace) location.replace(target)
  else location.hash = target
}
