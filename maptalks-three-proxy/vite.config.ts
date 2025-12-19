import { defineConfig } from "vite"
import { fileURLToPath } from "node:url"
import { dirname, resolve } from "node:path"
import dts from "vite-plugin-dts"

const __dirname = dirname(fileURLToPath(import.meta.url))
export default defineConfig({
  plugins: [
    dts({
      entryRoot: "src",
      tsconfigPath: "./tsconfig.json",
    }),
  ],
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },
  build: {
    minify: false,
    copyPublicDir: false,
    lib: {
      entry: resolve(__dirname, "src/index.ts"),
      // name: "maptalks",
      formats: ["es"],
      // fileName: (format, entry) => `${name}.${format}.js`,
    },
    rollupOptions: {
      external: ["maptalks", "three", "maptalks-gl"],
      output: {
        preserveModules: true,
        preserveModulesRoot: "src",
        entryFileNames: ({ name: fileName }) => {
          // 移除 src 前缀并保留目录结构
          return `${fileName.replace(/^src\//, "")}.js`
        },
        globals: {
          maptalks: "maptalks",
          "maptalks-gl": "maptalks",
          three: "THREE",
          vue: "Vue",
        },
      },
    },
  },
})
