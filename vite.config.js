import { defineConfig
} from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()
    ],
  // One style sheet, linked in every page. The styles of a country would otherwise arrive after its page is shown.
  build: { cssCodeSplit: false },
  server: {
    host: '0.0.0.0', // Essential for Docker!
    port: 5173,
    watch: {
      usePolling: true, // Ensures file changes are detected inside Docker
        },
    },
})
