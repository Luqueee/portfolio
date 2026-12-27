import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { metadataMarkup } from './src/lib/seo'
import { spotifyApi } from './server/vite-spotify'
import { blogContent } from './server/blog'
import { docsContent } from './server/docs'
import { demoContent } from './server/demos'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    blogContent(),
    docsContent(),
    demoContent(),
    spotifyApi(),
    {
      name: 'portfolio-seo-head',
      transformIndexHtml(html) {
        return html.replace('<!-- SEO_HEAD -->', metadataMarkup('/'))
      },
    },
  ],
})
