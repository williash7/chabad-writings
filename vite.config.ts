import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ base: './', plugins: [react()], assetsInclude: ['**/*.zip'], build: { assetsDir: '.', assetsInlineLimit: 0, chunkSizeWarningLimit: 100000 } });
