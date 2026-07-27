import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // The ayah dataset is a single 4.5 MB JSON; raising the warning limit keeps
  // the build output honest rather than noisy.
  build: { chunkSizeWarningLimit: 6000 },
});
