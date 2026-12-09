import { defineConfig } from 'vite'; // Import the Vite configuration helper
import react from '@vitejs/plugin-react'; // Import the React plugin for Vite

/**
 * Vite configuration for the project.
 * Defines plugins, server settings, and API proxying.
 */
export default defineConfig({
  plugins: [react()],
  server: {
    // Send API calls to the Express server (server/) during development.
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
});
