import {
  defaultClientConditions,
  defaultServerConditions,
  defineConfig,
  type UserConfig,
} from "vite";

// "source" resolves the workspace packages to their TypeScript sources, so `pnpm dev` works
// without building them first. The ssr conditions do the same for the demo tests, which Vitest
// runs in Node.
const config: UserConfig = defineConfig({
  base: "./",
  resolve: { conditions: ["source", ...defaultClientConditions] },
  ssr: { resolve: { conditions: ["source", ...defaultServerConditions] } },
});

export default config;
