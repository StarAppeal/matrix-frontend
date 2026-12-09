import {defineConfig, devices} from "@playwright/test";

const PORT = 9090;
const BASE_URL = `http://localhost:${PORT}`;

export default defineConfig({
    testDir: "./e2e",
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    reporter: process.env.CI ? [["list"], ["html", {open: "never"}]] : "list",
    use: {
        baseURL: BASE_URL,
        trace: "on-first-retry",
    },
    projects: [{name: "chromium", use: {...devices["Desktop Chrome"]}}],
    webServer: {
        // Runs the production build: the Expo dev server runs out of memory rendering routes on the server.
        // The API is mocked per test via page.route; same origin as the app avoids CORS.
        command: "npm run build && npm run start:prod",
        url: BASE_URL,
        reuseExistingServer: !process.env.CI,
        timeout: 300_000,
        env: {
            PORT: String(PORT),
            EXPO_PUBLIC_API_URL: `${BASE_URL}/api`,
            EXPO_PUBLIC_PREVIEW_WS_URL: "ws://localhost:1/unused",
            EXPO_PUBLIC_GUEST_ACCESS: "true",
            EXPO_PUBLIC_MEDIA_URL: "https://media.example.com",
            EXPO_PUBLIC_SITE_URL: "https://site.example.com",
        },
    },
});
