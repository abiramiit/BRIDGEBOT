// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro (build-only using cloudflare as a default target),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  // Force Nitro to run outside the Lovable sandbox and target Vercel.
  // Without this, the library skips Nitro entirely on non-sandbox builds
  // and the dist/ folder only contains a static client bundle with no
  // server handler — Vercel has nothing to route requests to, so every
  // URL returns 404: NOT_FOUND.
  nitro: {
    preset: "vercel",
  },
  vite: {
    optimizeDeps: {
      include: ["use-sync-external-store/shim/with-selector"],
    },
    build: {
      commonjsOptions: {
        include: [/use-sync-external-store/],
      },
    },
  },
});
