import { useSyncExternalStore } from 'react'

const subscribe = (notify: () => void) => {
  window.addEventListener('hashchange', notify)
  return () => window.removeEventListener('hashchange', notify)
}

export function useRoute() {
  const hash = useSyncExternalStore(subscribe, () => location.hash)
  const [view, search] = hash.slice(1).split('?')
  return { view: view || 'report', query: new URLSearchParams(search) }
}

export const sampleViews = new Set(['overview', 'execution', 'incident', 'verification', 'recovery', 'report', 'evolution'])

export function exampleHref(path: string) {
  const [view, search] = path.replace(/^#/, '').split('?')
  if (!sampleViews.has(view)) return '#' + path.replace(/^#/, '')
  const params = new URLSearchParams(search)
  params.set('example', '1')
  return '#' + view + '?' + params
}

export function repairLink(query: URLSearchParams, file?: number) {
  const params = new URLSearchParams()
  if (file !== undefined) params.set('file', String(file))
  if (query.size) params.set('replay', query.toString())
  return exampleHref('verification' + (params.size ? '?' + params : ''))
}

export function setQuery(changes: Record<string, string | undefined>, replace = false) {
  const [view, search] = location.hash.slice(1).split('?')
  const params = new URLSearchParams(search)
  for (const [key, value] of Object.entries(changes)) {
    if (value) params.set(key, value)
    else params.delete(key)
  }
  const target = '#' + (view || 'report') + (params.size ? '?' + params : '')
  if (replace) location.replace(target)
  else location.hash = target
}
