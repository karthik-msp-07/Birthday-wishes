import { defineConfig } from 'vite';
import { cpSync, existsSync, mkdirSync, readdirSync, statSync } from 'fs';
import { resolve, join, extname } from 'path';

function copyWebpFrames(srcDir, destDir) {
  if (!existsSync(srcDir)) return;
  mkdirSync(destDir, { recursive: true });
  for (const name of readdirSync(srcDir)) {
    const src = join(srcDir, name);
    if (!statSync(src).isFile()) continue;
    if (extname(name).toLowerCase() === '.webp') {
      cpSync(src, join(destDir, name));
    }
  }
}

export default defineConfig({
  base: '/Birthday-wishes/',
  server: {
    port: 5173,
    host: true,
  },
  plugins: [
    {
      name: 'copy-static-assets',
      closeBundle() {
        copyWebpFrames(resolve(__dirname, '1st'), resolve(__dirname, 'dist', '1st'));
        copyWebpFrames(resolve(__dirname, '2nd'), resolve(__dirname, 'dist', '2nd'));
        const audioSrc = resolve(__dirname, 'audio');
        const audioDest = resolve(__dirname, 'dist', 'audio');
        if (existsSync(audioSrc)) {
          cpSync(audioSrc, audioDest, { recursive: true });
        }
      },
    },
  ],
});
