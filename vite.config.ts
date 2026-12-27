import { defineConfig } from 'vitest/config';

export default defineConfig({
  // 하위 경로 호스팅이나 이후 Tauri/Electron 패키징에서도 에셋을 찾도록 상대 경로로 빌드한다.
  base: './',
  build: {
    // Phaser 본체만으로 기본 경고 기준(500 kB)을 넘는다.
    chunkSizeWarningLimit: 2000,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
