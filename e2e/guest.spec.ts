import {expect, test} from "@playwright/test";
import {json, mockBackend, user} from "./helpers";
import {hasOperatorPlaceholders} from "../src/legal/operator";

test.skip(hasOperatorPlaceholders(), "The guest button stays hidden until the imprint has a real address");

const guest = {
    ...user,
    name: "Guest-AB12",
    config: {isVisible: false, isAdmin: false, isGuest: true},
    guestExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    lastState: {global: {mode: "clock", brightness: 50}},
};

test("try it live: starts a guest session and lands on Home with the live matrix", async ({page}) => {
    let guestCreated = false;
    await mockBackend(page, {loggedIn: false});
    await page.route("**/api/auth/guest", (route) => {
        guestCreated = true;
        return json(route, {ok: true, data: {token: "t", expiresAt: guest.guestExpiresAt, apiKey: "lmx_demo"}}, 201);
    });
    await page.route("**/api/user/me", (route) =>
        guestCreated
            ? json(route, {ok: true, data: guest})
            : json(route, {ok: false, data: {message: "Unauthorized"}}, 401));
    await page.route("**/api/devices", (route) =>
        json(route, {ok: true, data: [{id: "v1", kind: "virtual", name: "Virtuelle Matrix", online: false}]}));
    await page.goto("/login");

    await page.getByRole("button", {name: "Try it live"}).click();

    await expect(page).not.toHaveURL(/\/login/);
    await expect(page.getByText(/Demo access · expires in 2[34] hours/)).toBeVisible();
    await expect(page.getByText("Live", {exact: true}).first()).toBeVisible();
    await expect(page.getByText(/Bearer lmx_demo/).first()).toBeVisible();
});

test("shows a hint when the demo is full", async ({page}) => {
    await mockBackend(page, {loggedIn: false});
    await page.route("**/api/auth/guest", (route) =>
        json(route, {ok: false, data: {message: "busy", code: "GUEST_LIMIT_REACHED"}}, 503));
    await page.goto("/login");

    await page.getByRole("button", {name: "Try it live"}).click();

    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText(/demo is busy/i)).toBeVisible();
});
