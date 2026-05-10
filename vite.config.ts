import path from 'node:path';

import nunjucks from 'nunjucks';
import nunjucksPlugin from 'vite-plugin-nunjucks';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { defineConfig } from 'vite';

const nunjucksEnv = new nunjucks.Environment(
  new nunjucks.FileSystemLoader(path.resolve(__dirname, 'src'), { noCache: true })
);

export default defineConfig({
  root: path.resolve(__dirname, 'src'),
  plugins: [
    nunjucksPlugin({
      nunjucksEnvironment: nunjucksEnv,
      templatesDir: path.resolve(__dirname, 'src')
    }),
    viteSingleFile()
  ],
  build: {
    outDir: path.resolve(__dirname, 'exchanges'),
    emptyOutDir: false,
    rollupOptions: {
      input: path.resolve(__dirname, 'src/index.html')
    }
  }
});

