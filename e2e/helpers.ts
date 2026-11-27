import type {Page, Route} from "@playwright/test";

export const user = {
    name: "tester",
    uuid: "u-1",
    _id: "id-1",
    config: {isVisible: true, isAdmin: false},
    lastFmUsername: "",
    location: {name: "Berlin", lat: 52.5, lon: 13.4},
    timezone: "Europe/Berlin",
    lastState: {global: {mode: "idle", brightness: 50}},
};

export const json = (route: Route, body: unknown, status = 200) =>
    route.fulfill({status, contentType: "application/json", body: JSON.stringify(body)});

/** Mocks the endpoints every authenticated screen touches. Later page.route calls take precedence. */
export async function mockBackend(page: Page, opts: { loggedIn: boolean }) {
    let loggedIn = opts.loggedIn;
    await page.route("**/api/**", (route) => {
        const {pathname} = new URL(route.request().url());
        const path = pathname.replace(/^\/api/, "");
        const method = route.request().method();

        if (path === "/user/me" && method === "GET") {
            return loggedIn ? json(route, {ok: true, data: user}) : json(route, {ok: false, data: {message: "Unauthorized"}}, 401);
        }
        if (path === "/auth/login") {
            loggedIn = true;
            return json(route, {ok: true, data: {message: "ok"}});
        }
        if (path === "/auth/logout") {
            loggedIn = false;
            return json(route, {ok: true, data: {message: "ok"}});
        }
        if (path === "/devices") return json(route, {ok: true, data: []});
        if (path === "/api-keys") return json(route, {ok: true, data: []});
        return json(route, {ok: true, data: {}});
    });
}
