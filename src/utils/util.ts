import { browser } from "wxt/browser";

interface Headers {
	[s: string]: string;
}
interface Data {
	[s: string]: string | Blob;
}

export const httpGet = async (url: string, headers: Headers = {}) => {
	return fetch(url, {
		headers,
		credentials: "include",
	});
};

export const httpPostForm = async (
	url: string,
	data: Data,
	headers: Headers = {},
) => {
	const formData = new FormData();
	for (const [key, value] of Object.entries(data)) {
		formData.append(key, value);
	}
	return fetch(url, {
		method: "POST",
		headers,
		credentials: "include",
		body: formData,
	});
};

export const getBase64Image = async (url: string): Promise<Blob> => {
	return (await fetch(url)).blob();
};

// Content-Type を正しく設定していない画像サーバーもあるため、汎用の型は許容する
const GENERIC_BLOB_TYPES = [
	"",
	"application/octet-stream",
	"binary/octet-stream",
];

/** 登録対象の画像を取得する。取得に失敗した場合や画像でない場合は例外を投げる */
export const fetchImage = async (url: string): Promise<Blob> => {
	const response = await fetch(url);
	if (!response.ok) {
		throw new Error(`Failed to fetch image: HTTP ${response.status}`);
	}
	const blob = await response.blob();
	const type = (blob.type.split(";")[0] ?? "").trim().toLowerCase();
	if (!type.startsWith("image/") && !GENERIC_BLOB_TYPES.includes(type)) {
		throw new Error(`Not an image: ${blob.type}`);
	}
	return blob;
};

const convertBlobToBase64 = (blob: Blob) => {
	return new Promise<string>((resolve, reject) => {
		const reader = new FileReader();
		reader.onerror = reject;
		reader.onload = () => resolve(reader.result as string);
		reader.readAsDataURL(blob);
	});
};

export const notif = async (message: string, imageUrl?: string) => {
	const blob = await getBase64Image(
		imageUrl || browser.runtime.getURL("/icon/128.png"),
	);
	await browser.notifications.create(`${Math.random()}`, {
		type: "basic",
		title: browser.runtime.getManifest().name,
		message,
		iconUrl: await convertBlobToBase64(blob),
	});
};

export const notifError = async (message: string) => {
	await notif(
		`${browser.i18n.getMessage("error")} : ${message}`,
		browser.runtime.getURL("/icon/128.png"),
	);
	console.error(message);
};
