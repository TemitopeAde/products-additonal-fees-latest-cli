import { defineConfig } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwind from '@tailwindcss/postcss';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, '../../..');

// Swap the Wix runtime pieces for local sample data so the real dashboard renders outside Wix.
const mockWix = {
  name: 'mock-wix',
  enforce: 'pre',
  resolveId(source) {
    if (source === '@wix/dashboard') return path.join(here, 'mock-dashboard.ts');
    if (source.endsWith('lib/api-client.ts')) return path.join(here, 'mock-api.ts');
    return null;
  },
};

export default defineConfig({
  root: here,
  plugins: [mockWix],
  resolve: { dedupe: ['react', 'react-dom'] },
  css: { postcss: { plugins: [tailwind()] } },
  server: { port: 5199, strictPort: true, fs: { allow: [projectRoot] } },
});
