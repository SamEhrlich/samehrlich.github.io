import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// "Updated" date on the page = date of the last commit, so every push refreshes it.
const lastCommitDate = new Date(`${execSync('git log -1 --format=%cs').toString().trim()}T00:00:00Z`)
  .toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

export default defineConfig({
  plugins: [react()],
  define: { __LAST_UPDATED__: JSON.stringify(lastCommitDate) },
  build: {
    // Two real pages rather than a client-side router: GitHub Pages serves /about/
    // directly, so there is no 404.html SPA-fallback hack to maintain.
    rollupOptions: {
      input: { main: 'index.html', about: 'about/index.html' },
    },
  },
  // strictPort so a busy 3001 fails loudly instead of silently moving the dev URL.
  server: { port: 3001, host: true, strictPort: true },
  preview: { port: 3001, strictPort: true },
});
