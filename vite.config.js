import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command }) => ({
  // GitHub Pages 주소: https://whonyone.github.io/boardgame_night/
  base: command === 'build' ? '/boardgame_night/' : '/',
  plugins: [react()],
  // 파일이 바뀐 걸 확실히 감지하도록 주기적으로 확인 (외부에서 파일을 고쳐도 바로 반영됨)
  server: { watch: { usePolling: true, interval: 300 } },
}))
