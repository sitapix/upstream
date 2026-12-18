import { registerHooks } from 'node:module'
import { extname } from 'node:path'

// Node runs the TypeScript tests directly. Resolve the same local imports as Vite.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.endsWith('.ts') && /^(src|\.\.?)\//.test(specifier)) {
      if (!extname(specifier)) specifier += '.ts'
      if (specifier.startsWith('src/')) specifier = new URL('../' + specifier, import.meta.url).href
    }
    return nextResolve(specifier, context)
  },
})
