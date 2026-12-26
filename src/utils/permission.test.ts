import { beforeEach, describe, expect, it, vi } from "vitest";

const request = vi.hoisted(() => vi.fn());
vi.mock("wxt/browser", () => ({ browser: { permissions: { request } } }));

import { imageOriginPattern, requestImagePermission } from "./permission";

beforeEach(() => {
	request.mockReset();
	vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("imageOriginPattern", () => {
	it.each([
		["https://cdn.example.com/a.png?b=c", "https://cdn.example.com/*"],
		["http://localhost:8080/a.png", "http://localhost/*"],
		["data:image/png;base64,AAAA", null],
		["blob:https://example.com/uuid", null],
		["not a url", null],
	])("%j -> %j", (input, expected) => {
		expect(imageOriginPattern(input)).toBe(expected);
	});
});

describe("requestImagePermission", () => {
	it("requests only the origin of the image", async () => {
		request.mockResolvedValue(true);
		await requestImagePermission("https://cdn.example.com/a.png");

		expect(request).toHaveBeenCalledExactlyOnceWith({
			origins: ["https://cdn.example.com/*"],
		});
	});

	it("does not request anything for embedded images", async () => {
		await requestImagePermission("data:image/png;base64,AAAA");

		expect(request).not.toHaveBeenCalled();
	});

	it("does not throw when the request fails", async () => {
		request.mockRejectedValue(new Error("no user input"));

		await expect(
			requestImagePermission("https://cdn.example.com/a.png"),
		).resolves.toBeUndefined();
	});
});
