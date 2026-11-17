// Paper inputs expose no accessible name on web, so fields are addressed by order
import {expect, test} from "@playwright/test";
import {json, mockBackend} from "./helpers";

test("redirects to login when not authenticated", async ({page}) => {
    await mockBackend(page, {loggedIn: false});
    await page.goto("/settings");
    await expect(page).toHaveURL(/\/login/);
});

test("logs in with valid credentials", async ({page}) => {
    await mockBackend(page, {loggedIn: false});
    await page.goto("/login");

    await page.getByRole("textbox").nth(0).fill("tester");
    await page.getByRole("textbox").nth(1).fill("secret");
    await page.getByRole("button", {name: "Sign in"}).click();

    await expect(page).not.toHaveURL(/\/login/);
});

test("shows an error for wrong credentials", async ({page}) => {
    await mockBackend(page, {loggedIn: false});
    await page.route("**/api/auth/login", (route) =>
        json(route, {ok: false, data: {message: "Invalid credentials", code: "INVALID_CREDENTIALS", details: {field: "password"}}}, 401));
    await page.goto("/login");

    await page.getByRole("textbox").nth(0).fill("tester");
    await page.getByRole("textbox").nth(1).fill("wrong");
    await page.getByRole("button", {name: "Sign in"}).click();

    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText(/invalid|incorrect|wrong/i).first()).toBeVisible();
});

test("returns to login when the session expires", async ({page}) => {
    await mockBackend(page, {loggedIn: true});
    await page.goto("/");
    await expect(page).not.toHaveURL(/\/login/);

    await page.route("**/api/**", (route) => json(route, {ok: false, data: {message: "Unauthorized"}}, 401));
    await page.goto("/modes/text");
    await expect(page).toHaveURL(/\/login/);
});
