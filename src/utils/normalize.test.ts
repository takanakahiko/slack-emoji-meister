import { describe, expect, it } from "vitest";
import { normalizeEmojiName, normalizeWorkspaceName } from "./normalize";

describe("normalizeWorkspaceName", () => {
	it.each([
		["myteam", "myteam"],
		[" MyTeam ", "myteam"],
		["my-team.slack.com", "my-team"],
		["https://MyTeam.slack.com/customize/emoji?a=b", "myteam"],
		["corp.enterprise.slack.com", "corp.enterprise"],
	])("%j -> %j", (input, expected) => {
		expect(normalizeWorkspaceName(input)).toBe(expected);
	});

	it.each([
		"",
		"my team",
		"example.com",
		"user@host",
		"https://app.slack.com/client/T000",
	])("rejects %j", (input) => {
		expect(normalizeWorkspaceName(input)).toBeNull();
	});
});

describe("normalizeEmojiName", () => {
	it.each([
		["foo", "foo"],
		[":foo:", "foo"],
		[" :foo: ", "foo"],
		["::", ""],
	])("%j -> %j", (input, expected) => {
		expect(normalizeEmojiName(input)).toBe(expected);
	});
});
