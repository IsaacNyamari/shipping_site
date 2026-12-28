import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), tailwindcss()],
  ssr: { noExternal: ['@eg/shared'] },
  build: { emptyOutDir: true, copyPublicDir: !isSsrBuild },
}));
