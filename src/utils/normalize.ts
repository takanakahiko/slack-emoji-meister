// app.slack.com などはワークスペースではないので受け付けない
const RESERVED_NAMES = ["app", "www", "api"];

/**
 * ユーザー入力 (名前・ドメイン・URL) からワークスペース名を取り出す。
 * ワークスペース名として解釈できない場合は null を返す。
 */
export const normalizeWorkspaceName = (input: string): string | null => {
	const name = input
		.trim()
		.toLowerCase()
		.replace(/^https?:\/\//, "")
		.replace(/[/?#].*$/, "")
		.replace(/\.slack\.com$/, "");
	// Enterprise Grid のドメインは <name>.enterprise.slack.com になる
	if (!/^[a-z0-9][a-z0-9-]*(\.enterprise)?$/.test(name)) return null;
	return RESERVED_NAMES.includes(name) ? null : name;
};

/** `:name:` 形式の入力も受け付け、コロンと前後の空白を取り除く */
export const normalizeEmojiName = (input: string): string =>
	input.replaceAll(":", "").trim();
