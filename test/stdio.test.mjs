import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const binPath = fileURLToPath(new URL("../bin/fantaisui-mcp.mjs", import.meta.url));

function runStdioSession(messages) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [binPath], { stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d.toString("utf8")));
    child.stderr.on("data", (d) => (stderr += d.toString("utf8")));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) return reject(new Error(`Exited ${code}: ${stderr}`));
      const lines = stdout
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => JSON.parse(l));
      resolve(lines);
    });
    for (const msg of messages) {
      child.stdin.write(JSON.stringify(msg) + "\n");
    }
    child.stdin.end();
  });
}

test("Stdio MCP server completes initialize, tools/list, and all 4 deterministic tool calls", async () => {
  const replies = await runStdioSession([
    {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "unit-test", version: "1.0.0" } },
    },
    { jsonrpc: "2.0", method: "notifications/initialized" },
    { jsonrpc: "2.0", id: 2, method: "tools/list" },
    {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "lookup_birth_zodiac",
        arguments: { birth_year: 79, is_roc_year: true, birth_month: 1, birth_day: 15 },
      },
    },
    {
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: {
        name: "check_fan_tai_sui",
        arguments: { target_year: "2027", signs: ["ox", "rabbit", "dragon", "dog"] },
      },
    },
    {
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: {
        name: "list_taiwan_temples_2027",
        arguments: { temple_slug: "songshan-ciyou" },
      },
    },
    {
      jsonrpc: "2.0",
      id: 6,
      method: "tools/call",
      params: {
        name: "get_xie_tai_sui_guide",
        arguments: { worship_type: "both" },
      },
    },
    {
      jsonrpc: "2.0",
      id: 7,
      method: "tools/call",
      params: {
        name: "list_taiwan_temples_2027",
        arguments: {},
      },
    },
  ]);

  assert.equal(replies.length, 7);
  assert.equal(replies[0].result.serverInfo.name, "fantaisui-almanac-mcp");
  assert.equal(replies[1].result.tools.length, 4);
  assert.equal(replies[2].result.structuredContent.zodiac_by_lichun.zh, "蛇");
  assert.equal(replies[3].result.structuredContent.family_merged_solar_term_dates_2027.merged_unique_date_count, 6);
  assert.match(replies[4].result.structuredContent.temple.open_time_2027, /06:30/);
  assert.equal(replies[5].result.structuredContent.key_dates.close_2026_horse_year.gregorian_date, "2027-01-31");
  assert.equal(replies[6].result.structuredContent.count, 20);
});
