import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	addListener: vi.fn(),
	executeScript: vi.fn(),
	addEmojiToWorkspace: vi.fn(),
	requestPermission: vi.fn(),
}));

vi.mock("wxt/browser", () => ({
	browser: {
		contextMenus: { onClicked: { addListener: mocks.addListener } },
		i18n: { getMessage: (key: string) => key },
		permissions: { request: mocks.requestPermission },
		scripting: { executeScript: mocks.executeScript },
	},
}));
vi.mock("@/utils/slack", () => ({
	addEmojiToWorkspace: mocks.addEmojiToWorkspace,
}));

import "./contextmenu";

const onClicked = mocks.addListener.mock.calls[0]?.[0];
const click = () =>
	onClicked(
		{ menuItemId: "addemoji-[new-work-space]", srcUrl: "https://a.test/a.png" },
		{ id: 1 },
	);

beforeEach(() => {
	mocks.executeScript.mockReset();
	mocks.addEmojiToWorkspace.mockReset();
	mocks.requestPermission.mockReset();
	// Vitest では boolean の環境変数が文字列になるため、空文字で false を表す
	vi.stubEnv("FIREFOX", "");
});

afterEach(() => {
	vi.unstubAllEnvs();
});

it("stops when the workspace prompt is cancelled", async () => {
	mocks.executeScript.mockResolvedValue([{ result: null }]);
	await click();
	await new Promise((resolve) => setTimeout(resolve));

	expect(mocks.executeScript).toHaveBeenCalledTimes(1);
	expect(mocks.addEmojiToWorkspace).not.toHaveBeenCalled();
});

it("registers the emoji with the entered names", async () => {
	mocks.executeScript
		.mockResolvedValueOnce([{ result: "myteam" }])
		.mockResolvedValueOnce([{ result: "foo" }]);
	await click();

	await vi.waitFor(() =>
		expect(mocks.addEmojiToWorkspace).toHaveBeenCalledWith(
			"https://a.test/a.png",
			"myteam",
			"foo",
		),
	);
	// Chrome は activeTab で画像を取得できるため、権限を求めない
	expect(mocks.requestPermission).not.toHaveBeenCalled();
});

it("requests the image permission synchronously on click in Firefox", async () => {
	vi.stubEnv("FIREFOX", "true");
	mocks.requestPermission.mockResolvedValue(false);
	mocks.executeScript.mockResolvedValue([{ result: "foo" }]);
	click();

	// await を挟むとユーザー操作とみなされず、Firefox に拒否される
	expect(mocks.requestPermission).toHaveBeenCalledExactlyOnceWith({
		origins: ["https://a.test/*"],
	});
	// 拒否されても登録処理は続ける
	await vi.waitFor(() => expect(mocks.addEmojiToWorkspace).toHaveBeenCalled());
});
