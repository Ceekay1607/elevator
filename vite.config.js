import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' để thư mục dist chạy được ở bất kỳ đường dẫn con nào khi deploy.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5175 }
})
