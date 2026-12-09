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

test("offers the video without loading it before play", async ({page}) => {
    await mockBackend(page, {loggedIn: false});
    const requested: string[] = [];
    page.on("request", (r) => requested.push(r.url()));
    await page.goto("/welcome");

    const video = page.getByLabel(/^Video of the real matrix/);
    await expect(video).toBeVisible();
    await expect(video).toHaveAttribute("src", "https://media.example.com/landing-en.mp4");
    await expect(video).toHaveAttribute("poster", "/video/poster.jpg");
    const poster = await page.request.get("/video/poster.jpg");
    expect(poster.headers()["content-type"]).toBe("image/jpeg");
    expect(requested.filter((url) => url.endsWith(".mp4"))).toEqual([]);
});

test("gives link previews a title, a description and an image without running JavaScript", async ({request}) => {
    const html = await (await request.get("/")).text();
    expect(html).toContain('property="og:title" content="LED Matrix – a 64 × 64 LED display you program yourself"');
    expect(html).toMatch(/<meta name="description" content="A 64 × 64 LED matrix/);
    const image = html.match(/property="og:image" content="https:\/\/site\.example\.com([^"]+)"/);
    expect((await request.get(image![1])).headers()["content-type"]).toBe("image/jpeg");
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
