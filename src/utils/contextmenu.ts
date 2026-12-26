import type { Browser } from "wxt/browser";
import { browser } from "wxt/browser";
import { requestImagePermission } from "@/utils/permission";
import { addEmojiToWorkspace } from "@/utils/slack";
import { getWorkspaces } from "@/utils/storage";

// background から prompt を使ってユーザー入力を取得する無理矢理な実装
function getUserInputFromActiveTab(tabId: number, message: string) {
	return browser.scripting
		.executeScript({
			target: { tabId },
			func: (m: string) => {
				const userInput = window.prompt(m);
				return userInput;
			},
			args: [message],
		})
		.then((results) => {
			const result = results[0]?.result;
			if (result !== null && result !== undefined) {
				return result as string;
			}
			return null;
		});
}

browser.contextMenus.onClicked.addListener(async (info, tab) => {
	if (info.menuItemId.toString().startsWith("addemoji-")) {
		AddEmojiListener(info, tab);
	}
});

const AddEmojiListener = async (
	info: Browser.contextMenus.OnClickData,
	tab: Browser.tabs.Tab | undefined,
) => {
	if (info.srcUrl === undefined || tab?.id === undefined) {
		return;
	}
	// Firefox の activeTab では background から画像を取得できないため、権限を求める
	if (import.meta.env.FIREFOX) {
		await requestImagePermission(info.srcUrl);
	}
	const workspace =
		info.menuItemId.toString() === "addemoji-[new-work-space]"
			? await getUserInputFromActiveTab(
					tab.id,
					browser.i18n.getMessage("promptWorkspaceName"),
				)
			: info.menuItemId.toString().replace("addemoji-", "");
	if (workspace === null) {
		return;
	}
	const emojiName = await getUserInputFromActiveTab(
		tab.id,
		browser.i18n.getMessage("promptEmojiName"),
	);
	if (emojiName === null) {
		return;
	}
	addEmojiToWorkspace(info.srcUrl, workspace, emojiName);
};

export const reloadContextMenu = async () => {
	const workspaces = await getWorkspaces();

	browser.contextMenus.removeAll();
	const id = browser.contextMenus.create({
		id: Math.random().toString(32).substring(2),
		title: browser.i18n.getMessage("contextMenuTitle"),
		contexts: ["image"],
	});

	for (const workspace of workspaces) {
		browser.contextMenus.create({
			id: `addemoji-${workspace}`,
			title: browser.i18n.getMessage(
				"contextMenuTitleForAddEmojiToExistingWorkspace",
				[workspace],
			),
			contexts: ["image"],
			parentId: id,
		});
	}

	browser.contextMenus.create({
		id: "addemoji-[new-work-space]",
		title: browser.i18n.getMessage("contextMenuTitleForAddEmojiToNewWorkspace"),
		contexts: ["image"],
		parentId: id,
	});
};
