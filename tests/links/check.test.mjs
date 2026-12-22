import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "@playwright/test";
import { checkLink } from "./check.mjs";

test("check the final main-frame navigation after HTTP 200", async (t) => {
	const browser = await chromium.launch({ channel: "chromium" });
	t.after(() => browser.close());
	const page = await browser.newPage();
	await page.route("https://example.test/**", (route) => {
		const path = new URL(route.request().url()).pathname;
		if (path === "/broken") return route.abort("connectionrefused");
		return route.fulfill({
			contentType: "text/html",
			body: path === "/redirect"
				? '<p>Redirecting</p><script>setTimeout(() => location.href = "/broken", 100)</script>'
				: '<p>Documentation</p><iframe src="/broken"></iframe>',
		});
	});

	await assert.rejects(
		checkLink(page, "https://example.test/redirect", { settleMs: 1000 }),
		/ERR_CONNECTION_REFUSED.*example\.test\/broken/,
	);
	await checkLink(page, "https://example.test/docs", { settleMs: 500 });
});
