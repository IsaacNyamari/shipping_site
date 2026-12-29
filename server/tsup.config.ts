import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    vercel: 'src/vercel.ts',
    seed: 'src/seed/seed.ts',
    'create-admin': 'src/seed/create-admin.ts',
    'import-images': 'src/seed/import-images.ts',
  },
  format: ['esm'],
  target: 'node22',
  clean: true,
  sourcemap: true,
  noExternal: ['@eg/shared'],
  external: ['vite'],
});
