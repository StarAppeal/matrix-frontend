import {expect, test} from "@playwright/test";
import {mockBackend} from "./helpers";

test("names the current page in the browser tab", async ({page}) => {
    await mockBackend(page, {loggedIn: true});
    await page.goto("/");
    await expect(page).toHaveTitle("Home – LED Matrix");

    await page.getByTestId("nav-settings").click();
    await expect(page).toHaveTitle("Settings – LED Matrix");

    // The home tab stays mounted in the background and takes the title back once it is focused again
    await page.getByTestId("nav-index").click();
    await expect(page).toHaveTitle("Home – LED Matrix");

    await page.goto("/modes/clock");
    await expect(page).toHaveTitle("Clock – LED Matrix");
});

test("serves the favicon linked in the page head", async ({page, request}) => {
    await mockBackend(page, {loggedIn: false});
    await page.goto("/login");
    await expect(page).toHaveTitle("Sign in – LED Matrix");

    const href = await page.locator('link[rel="icon"]').getAttribute("href");
    const res = await request.get(href!);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/");
});
