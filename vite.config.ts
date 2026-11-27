import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    hmr: process.env.DISABLE_HMR !== 'true',
    fs: { deny: ['.env', '.env.*', '**/.git/**', '**/data/**', '**/*.db*', '**/*.sqlite*', '**/*.{pem,key,crt}'] },
  },
});
