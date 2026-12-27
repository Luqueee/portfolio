import { useEffect, type ReactNode } from 'react'
import { trackEvent } from '../lib/analytics'
import { Analytics } from '@vercel/analytics/react'
import { Outlet } from 'react-router'
import { Header } from '../components/layout/header'
import { Footer } from '../components/layout/footer'
import { PageMetadata } from './page-metadata'
import { useScrollReveal, useScrollToTop } from '../hooks/route-effects'
import { useBackgroundParallax } from '../hooks/use-background-parallax'

export function SiteLayout({ children }: { children?: ReactNode }) {
  useScrollToTop()
  useScrollReveal()
  useBackgroundParallax()
  useEffect(() => {
    if (import.meta.env.VITE_ANALYTICS_EVENTS !== '1') return
    const outbound = (event: MouseEvent) => {
      const link = event.target instanceof Element && event.target.closest('a')
      if (!link) return
      const site = link.hostname.replace(/^www\./, '')
      if (site === 'github.com' || site === 'npmjs.com') trackEvent('Outbound click', { site })
    }
    document.addEventListener('click', outbound)
    return () => document.removeEventListener('click', outbound)
  }, [])

  return (
    <>
      <PageMetadata />
      <div className="flex min-h-screen flex-col">
        <Header />
        {children ?? <Outlet />}
        <Footer />
      </div>
      <Analytics />
    </>
  )
}
