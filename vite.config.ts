import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";
import AutoImport from "unplugin-auto-import/vite";
import Components from "unplugin-vue-components/vite";
import { ElementPlusResolver } from "unplugin-vue-components/resolvers";
import path from "node:path";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    base: env.VITE_BASE_PATH ?? "/",
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "src"),
      },
    },
    plugins: [
      vue(),
      AutoImport({
        imports: ["vue", "vue-router", "pinia"],
        // importStyle: false — the full Element Plus theme is already loaded once
        // via the static `import "element-plus/dist/index.css"` in main.ts. Letting
        // the resolver lazily inject per-component `theme-chalk/src/var.scss` on
        // first mount re-declares `:root { --el-color-primary: #409eff; --el-border-radius-base: 4px }`
        // AFTER `src/styles/element-overrides.scss`, which silently restores the
        // Element Plus default look. See openspec/changes/fix-ep-cascade-override.
        resolvers: [ElementPlusResolver({ importStyle: false })],
        dts: "src/types/auto-imports.d.ts",
        eslintrc: { enabled: true },
      }),
      Components({
        resolvers: [ElementPlusResolver({ importStyle: false })],
        dts: "src/types/components.d.ts",
      }),
    ],
    css: {
      preprocessorOptions: {
        scss: {
          silenceDeprecations: ["legacy-js-api", "import"],
        },
      },
    },
    server: {
      host: env.VITE_DEV_HOST ?? "127.0.0.1",
      port: Number(env.VITE_DEV_PORT ?? 5173),
      strictPort: false,
      proxy: {
        "/api": {
          target: env.VITE_API_PROXY ?? "http://127.0.0.1:8080",
          changeOrigin: true,
        },
        // No /actuator proxy: the SPA does not call actuator, and it now lives on a
        // separate, network-isolated management port (:9090, loopback) rather than the
        // app port — proxying it through the dev server is neither needed nor correct.
      },
    },
    build: {
      target: "es2022",
      sourcemap: mode !== "production",
      cssCodeSplit: true,
      rollupOptions: {
        onwarn(warning, defaultHandler) {
          // @vueuse/core ships `/* #__PURE__ */` annotations in positions Rolldown
          // cannot interpret. It is harmless tree-shaking noise from a dependency, so
          // drop it here to keep real build warnings visible.
          if (
            warning.code === "INVALID_ANNOTATION" &&
            /node_modules/.test(warning.id ?? warning.message ?? "")
          ) {
            return;
          }
          defaultHandler(warning);
        },
      },
    },
    test: {
      environment: "jsdom",
      globals: true,
      include: ["src/**/*.{test,spec}.ts"],
      coverage: {
        provider: "v8",
        reporter: ["text", "html"],
      },
    },
  };
});
