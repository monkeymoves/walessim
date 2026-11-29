// Runs e2e specs against an already running dev server (BASE), for checks without a build.
// Usage: npx vite --port 4393 --strictPort --host 127.0.0.1, then
//   BASE=http://127.0.0.1:4393 npx playwright test -c design/scripts/pw-dev.config.ts <spec name>
import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "../../tests/e2e",
  timeout: 180_000,
  use: { baseURL: process.env.BASE ?? "http://127.0.0.1:4393" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } }],
});
