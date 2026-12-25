import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const directory = (name: string) =>
  fileURLToPath(new URL(name, import.meta.url));

// 会話の中の画面は、ほかのファイルを読めない。どの画面も 1 つの HTML にまとめる。
// 1 度のビルドでまとめられる画面は 1 つなので、画面の名前を --mode で受け取る
export default defineConfig(({ mode }) => ({
  root: directory(`src/web/${mode}`),
  plugins: [viteSingleFile()],
  build: {
    outDir: directory(`dist/web/${mode}`),
    emptyOutDir: true,
  },
}));
