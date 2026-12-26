import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
	addListener: vi.fn(),
	executeScript: vi.fn(),
	addEmojiToWorkspace: vi.fn(),
}));

vi.mock("wxt/browser", () => ({
	browser: {
		contextMenus: { onClicked: { addListener: mocks.addListener } },
		i18n: { getMessage: (key: string) => key },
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
});
