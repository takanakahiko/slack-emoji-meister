import { browser } from "wxt/browser";

/** 画像の配信元だけを対象にした match pattern を返す。http(s) 以外は null */
export const imageOriginPattern = (imageUrl: string): string | null => {
	if (!URL.canParse(imageUrl)) return null;
	const { protocol, hostname } = new URL(imageUrl);
	if (protocol !== "http:" && protocol !== "https:") return null;
	// match pattern にはポート番号を書けないため hostname を使う
	return `${protocol}//${hostname}/*`;
};

/**
 * 画像の配信元へのアクセス権限を求める。許可済みの場合は確認が表示されない。
 * ユーザー操作の直後にしか呼べないため、クリックイベント内で await より前に呼ぶこと。
 * 拒否されても CORS が許可された画像は取得できるため、例外は投げない。
 */
export const requestImagePermission = async (
	imageUrl: string,
): Promise<void> => {
	const pattern = imageOriginPattern(imageUrl);
	if (!pattern) return;
	try {
		await browser.permissions.request({ origins: [pattern] });
	} catch (e) {
		console.error(e);
	}
};
