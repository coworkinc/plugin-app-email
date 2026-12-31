import assert from "node:assert/strict";
import test from "node:test";
import { loadApp } from "../../../tests/helpers/real-db.mjs";

const { app } = await loadApp("mcp-read-only-hints", `export { emailTools } from "./extensions/plugin-app-email/src/tools/index.ts";`);
const offered = app.emailTools.filter((tool) => tool.mcp);
const isRead = (tool) => tool.mcp.scope === "mcp:read" || tool.name === "get_send_request";

test("every MCP tool that only reads says so, and no other tool does", () => {
	assert.ok(offered.some(isRead));
	for (const tool of offered) assert.equal(!!tool.mcp.readOnly, isRead(tool), tool.name);
});
