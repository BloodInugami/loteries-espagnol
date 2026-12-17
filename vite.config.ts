import { defineConfig } from 'vite'

export default defineConfig({
  // Doit correspondre au nom du dépôt GitHub : le site est servi sous /loteries-espagnol/.
  // Tous les chemins (JS, CSS, manifest, service worker) sont calculés à partir de ce préfixe.
  base: '/loteries-espagnol/',
})
