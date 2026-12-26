import { browser } from "wxt/browser";
import { reloadContextMenu } from "@/utils/contextmenu";
import { normalizeEmojiName, normalizeWorkspaceName } from "@/utils/normalize";
import { getWorkspaces, setWorkspaces } from "@/utils/storage";
import { fetchImage, httpGet, httpPostForm, notif, notifError } from "./util";

export const addEmojiToWorkspace = async (
	imageUrl: string | null,
	workspaceInput: string | null,
	emojiInput: string | null,
): Promise<void> => {
	const workspaceName = normalizeWorkspaceName(workspaceInput ?? "");
	const emojiName = normalizeEmojiName(emojiInput ?? "");
	if (!imageUrl || !workspaceName || !emojiName) {
		await notifError(
			`imageUrl: ${imageUrl}, workspaceName: ${workspaceInput}, emojiName: ${emojiInput}`,
		);
		return;
	}

	let sessionInfo: SessionInfo | undefined;
	try {
		sessionInfo = await getSessionInfo(workspaceName);
	} catch (e) {
		await notifError(`${workspaceName}.slack.com: ${e}`);
		return;
	}
	if (!sessionInfo) {
		openLoginForm(workspaceName);
		return;
	}

	const workspaces = await getWorkspaces();
	if (!workspaces.includes(workspaceName)) {
		workspaces.push(workspaceName);
		await setWorkspaces(workspaces);
		reloadContextMenu();
	}

	let base64image = new Blob();
	try {
		base64image = await fetchImage(imageUrl);
	} catch (e) {
		await browser.tabs.create({
			url: imageUrl,
		});
		await notif(browser.i18n.getMessage("fetchImageFailBody"));
		console.error(e);
		return;
	}

	try {
		const formData = {
			mode: "data",
			name: emojiName,
			image: base64image,
			token: sessionInfo.api_token,
		};
		const response = await httpPostForm(
			uploadEmojiApiUrl(sessionInfo),
			formData,
		);
		const result: { ok?: boolean; error?: string } | null = await response
			.json()
			.catch(() => null);
		if (!response.ok || !result?.ok) {
			const reason = result?.error ?? `HTTP ${response.status}`;
			await notif(
				`${browser.i18n.getMessage("registrationFailBody")} (${reason})`,
			);
			return;
		}
	} catch (e) {
		await notifError(`${e}`);
		return;
	}

	const notifyMessage = browser.i18n.getMessage("registrationSuccessBody", [
		emojiName,
		workspaceName,
	]);
	await notif(notifyMessage, imageUrl);
};

export interface SessionInfo {
	api_token: string;
	version_uid: string;
	version_ts: string;
}

export const getSessionInfo = async (
	workspaceName: string,
): Promise<SessionInfo | undefined> => {
	const emojiCustomizeUrl = `https://${workspaceName}.slack.com/customize/emoji`;
	const response = await httpGet(emojiCustomizeUrl);
	console.log(response.url, emojiCustomizeUrl);
	if (response.url !== emojiCustomizeUrl) {
		return;
	}

	const responseText = await response.text();

	const apiTokenMatches = responseText.match(/"api_token":"(.+?)"/);
	if (!apiTokenMatches || !apiTokenMatches[1]) {
		return;
	}

	const versionUidMatches = responseText.match(/"version_uid":"(.+?)"/);
	if (!versionUidMatches || !versionUidMatches[1]) {
		return;
	}

	const versionTsMatches = responseText.match(/"version_ts":([0-9]+?),/);
	if (!versionTsMatches || !versionTsMatches[1]) {
		return;
	}

	return {
		api_token: apiTokenMatches[1],
		version_uid: versionUidMatches[1],
		version_ts: versionTsMatches[1],
	};
};

export const openLoginForm = (workspaceName: string) => {
	notif(browser.i18n.getMessage("requestLogin", [workspaceName]));
	browser.tabs.create({
		url: `https://${workspaceName}.slack.com`,
	});
};

const getXId = (sessionInfo: SessionInfo): string => {
	const versionUidTop = sessionInfo.version_uid.substr(0, 8);
	return `${versionUidTop}-${Date.now() / 1000}`;
};

const uploadEmojiApiUrl = (sessionInfo: SessionInfo) => {
	return `https://emoji-api.slack.com/api/emoji.add?_x_id=${getXId(sessionInfo)}`;
};
