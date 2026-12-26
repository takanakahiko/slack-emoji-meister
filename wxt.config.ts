import { defineConfig } from "wxt";

export default defineConfig({
	srcDir: "src",
	imports: false,
	manifest: ({ browser }) => ({
		name: "__MSG_appName__",
		short_name: "__MSG_appShortName__",
		description: "__MSG_appDescription__",
		default_locale: "en",
		permissions: [
			"contextMenus",
			"storage",
			"notifications",
			"activeTab",
			"scripting",
		],
		host_permissions: [
			"https://*.slack.com/customize/emoji",
			"https://*.slack.com/api/emoji.add",
		],
		homepage_url: "https://takanakahiko.github.io/slack-emoji-meister/",
		browser_specific_settings: {
			gecko: {
				id: "{9ED01125-62DA-4FEE-96A2-1871C6876A27}",
			},
		},
		// Firefox の activeTab には画像の取得権限が含まれないため、クリック時に配信元ごとに求める
		...(browser === "firefox" && { optional_permissions: ["*://*/*"] }),
	}),
});
