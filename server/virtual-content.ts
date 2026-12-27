import path from 'node:path'
import type { Plugin } from 'vite'

/** Serves `virtual:<name>` from the Markdown files under `content/<name>`, reloading when they change. */
export function virtualContent(name: string, load: (directory: string) => Promise<string>): Plugin {
  const virtualModuleId = `virtual:${name}`
  const resolvedVirtualModuleId = `\0${virtualModuleId}`
  let contentDirectory = ''

  return {
    name: `portfolio-${name}-content`,
    enforce: 'pre',
    configResolved(config) {
      contentDirectory = path.resolve(config.root, 'content', name)
    },
    resolveId(id) {
      if (id === virtualModuleId) return resolvedVirtualModuleId
    },
    load(id) {
      if (id === resolvedVirtualModuleId) return load(contentDirectory)
    },
    buildStart() {
      this.addWatchFile(contentDirectory)
    },
    configureServer(server) {
      server.watcher.add(contentDirectory)
      server.watcher.on('all', (event, file) => {
        if (event !== 'add' && event !== 'change' && event !== 'unlink') return
        if (!file.startsWith(`${contentDirectory}${path.sep}`) || !file.endsWith('.md')) return
        const module = server.moduleGraph.getModuleById(resolvedVirtualModuleId)
        if (module) server.moduleGraph.invalidateModule(module)
        server.ws.send({ type: 'full-reload' })
      })
    },
  }
}
