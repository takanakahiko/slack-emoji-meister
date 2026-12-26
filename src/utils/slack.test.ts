import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	createNotification: vi.fn(),
	createTab: vi.fn(),
	setStorage: vi.fn(),
	fetch: vi.fn(),
}));

vi.mock("wxt/browser", () => ({
	browser: {
		i18n: {
			getMessage: (key: string, args: string[] = []) =>
				[key, ...args].join(" "),
		},
		notifications: { create: mocks.createNotification },
		runtime: {
			getManifest: () => ({ name: "test" }),
			getURL: (path: string) => `chrome-extension://test${path}`,
		},
		storage: { sync: { get: async () => ({}), set: mocks.setStorage } },
		tabs: { create: mocks.createTab },
	},
}));
vi.mock("@/utils/contextmenu", () => ({ reloadContextMenu: vi.fn() }));

import { addEmojiToWorkspace } from "./slack";

const IMAGE_URL = "https://example.com/a.png";
const SESSION_HTML =
	'{"api_token":"token","version_uid":"0123456789","version_ts":123,}';

const imageResponse = () =>
	new Response("image", { headers: { "content-type": "image/png" } });

let session: () => Response;
let image: () => Response;
let upload: () => Response;

const uploadCalls = () =>
	mocks.fetch.mock.calls.filter(([url]) => url.includes("/api/emoji.add"));
const messages = () =>
	mocks.createNotification.mock.calls.map(([, options]) => options.message);

beforeEach(() => {
	vi.clearAllMocks();
	vi.spyOn(console, "log").mockImplementation(() => {});
	vi.spyOn(console, "error").mockImplementation(() => {});
	vi.stubGlobal(
		"FileReader",
		class {
			result = "data:image/png;base64,";
			onload?: () => void;
			readAsDataURL() {
				queueMicrotask(() => this.onload?.());
			}
		},
	);
	session = () => new Response(SESSION_HTML);
	image = imageResponse;
	upload = () => Response.json({ ok: true });
	mocks.fetch.mockImplementation(async (url: string) => {
		if (url.startsWith("chrome-extension://")) return imageResponse();
		if (url === IMAGE_URL) return image();
		if (url.includes("/api/emoji.add")) return upload();
		const response = session();
		// fetch と同じくホスト名を小文字化した URL を返す
		Object.defineProperty(response, "url", { value: new URL(url).href });
		return response;
	});
	vi.stubGlobal("fetch", mocks.fetch);
});

describe("addEmojiToWorkspace", () => {
	it("normalizes the inputs before registering", async () => {
		await addEmojiToWorkspace(IMAGE_URL, "MyTeam", ":foo:");

		expect(uploadCalls()).toHaveLength(1);
		expect(uploadCalls()[0]?.[1].body.get("name")).toBe("foo");
		expect(mocks.setStorage).toHaveBeenCalledWith({ workspaces: ["myteam"] });
		expect(messages()).toEqual(["registrationSuccessBody foo myteam"]);
	});

	it("notifies when the workspace cannot be reached", async () => {
		session = () => {
			throw new TypeError("Failed to fetch");
		};
		await addEmojiToWorkspace(IMAGE_URL, "myteam", "foo");

		expect(messages()).toEqual([
			"error : myteam.slack.com: TypeError: Failed to fetch",
		]);
	});

	it.each([
		["an error status", () => new Response("", { status: 404 })],
		[
			"a non-image",
			() => new Response("", { headers: { "content-type": "text/html" } }),
		],
	])("does not upload when the image URL returns %s", async (_, response) => {
		image = response;
		await addEmojiToWorkspace(IMAGE_URL, "myteam", "foo");

		expect(uploadCalls()).toHaveLength(0);
		expect(messages()).toEqual(["fetchImageFailBody"]);
	});

	it("accepts images served with a generic content type", async () => {
		image = () =>
			new Response("image", {
				headers: { "content-type": "application/octet-stream" },
			});
		await addEmojiToWorkspace(IMAGE_URL, "myteam", "foo");

		expect(uploadCalls()).toHaveLength(1);
	});

	it.each([
		[
			"the Slack error code",
			() => Response.json({ ok: false, error: "error_name_taken" }),
			"error_name_taken",
		],
		[
			"the HTTP status for a non-JSON response",
			() => new Response("oops", { status: 503 }),
			"HTTP 503",
		],
	])("reports %s", async (_, response, reason) => {
		upload = response;
		await addEmojiToWorkspace(IMAGE_URL, "myteam", "foo");

		expect(messages()).toEqual([`registrationFailBody (${reason})`]);
	});
});
