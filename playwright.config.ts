import { defineConfig, devices } from "@playwright/test";

// E2E_PORT lets a second checkout (a git worktree) run its e2e beside this one without reusing its server.
const port = Number(process.env.E2E_PORT ?? 4174);

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 120_000,
  use: { baseURL: `http://localhost:${port}`, viewport: { width: 1440, height: 900 } },
  webServer: { command: `npx vite preview --port ${port} --strictPort`, port, reuseExistingServer: true },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } }],
});
