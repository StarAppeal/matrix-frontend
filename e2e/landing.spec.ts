import {expect, test} from "@playwright/test";
import {mockBackend} from "./helpers";

test("shows the landing page with the recorded demo on the start page", async ({page}) => {
    await mockBackend(page, {loggedIn: false});
    const frames = page.waitForResponse((res) => res.url().endsWith("/demo/frames.bin.gz"));
    await page.goto("/");

    await expect(page).toHaveURL(/\/welcome/);
    await expect(page.getByRole("heading", {name: "64 × 64 pixels you program yourself"})).toBeVisible();
    expect((await frames).status()).toBe(200);
    await expect(page.locator("canvas")).toBeVisible();
    await expect(page.getByText("Preview unavailable")).toHaveCount(0);

    await page.getByRole("button", {name: "Sign in"}).click();
    await expect(page).toHaveURL(/\/login/);
});

test("explains the developer API with copyable examples", async ({page}) => {
    await mockBackend(page, {loggedIn: false});
    await page.goto("/welcome");
    await page.getByRole("button", {name: "For developers"}).click();

    await expect(page).toHaveURL(/\/developers/);
    await expect(page.getByText(/\/api\/v1\/display\/text/)).toBeVisible();
    await expect(page.getByText(/Bearer lmx_\.\.\./).first()).toBeVisible();
});

test("counts the visit and a click on register interest", async ({page}) => {
    await mockBackend(page, {loggedIn: false});
    const view = page.waitForRequest((r) => r.url().endsWith("/api/usage") && r.method() === "POST");
    await page.goto("/welcome");
    expect((await view).postDataJSON()).toEqual({event: "landing_view"});

    const click = page.waitForRequest((r) => r.url().endsWith("/api/usage") && r.postDataJSON()?.event === "interest_click");
    await page.getByRole("button", {name: "Register interest"}).click();
    await click;
});
