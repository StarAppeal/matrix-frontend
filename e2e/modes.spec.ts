import {expect, test} from "@playwright/test";
import {json, mockBackend} from "./helpers";

test("saving text mode sends the edited state to the backend", async ({page}) => {
    await mockBackend(page, {loggedIn: true});
    await page.goto("/modes/text");

    await page.getByRole("textbox").first().fill("Hello E2E");

    const request = page.waitForRequest((r) => r.url().endsWith("/api/user/me/state") && r.method() === "PUT");
    await page.route("**/api/user/me/state", (route) => json(route, {ok: true, data: {message: "ok"}}));
    await page.getByRole("button", {name: "Send to Matrix"}).first().click();

    const body = (await request).postDataJSON();
    expect(body.lastState.global.mode).toBe("text");
    expect(body.lastState.text.text).toBe("Hello E2E");
});
