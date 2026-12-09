import { defineConfig, devices } from "@playwright/test";

const urlBase = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3100";

export default defineConfig({
    testDir: "./e2e",
    fullyParallel: false,
    workers: 1,
    forbidOnly: Boolean(process.env.CI),
    retries: process.env.CI ? 2 : 0,
    timeout: 45_000,
    expect: {
        timeout: 10_000,
    },
    reporter: [["list"], ["html", { open: "never" }]],
    use: {
        baseURL: urlBase,
        locale: "pt-BR",
        trace: "on-first-retry",
        screenshot: "only-on-failure",
    },
    projects: [
        {
            name: "chromium",
            use: { ...devices["Desktop Chrome"] },
        },
    ],
    webServer: process.env.PLAYWRIGHT_BASE_URL
        ? undefined
        : {
              command: "npm run build && npm run start -- --hostname localhost --port 3100",
              url: urlBase,
              reuseExistingServer: !process.env.CI,
              timeout: 180_000,
          },
});
