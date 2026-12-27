import { track } from '@vercel/analytics'

// Opt-in (custom events need a paid Vercel plan). Never send typed text, search terms or identifiers.
export function trackEvent(name: string, properties?: Record<string, string>) {
  if (import.meta.env.VITE_ANALYTICS_EVENTS === '1') track(name, properties)
}
