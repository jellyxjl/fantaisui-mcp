#!/usr/bin/env node
import { handleRpcPayload } from "../src/core.mjs";

// Supports standard MCP newline-delimited JSON-RPC 2.0 over stdio
// as well as Content-Length framed messages for compatibility with older inspectors.
let buffer = Buffer.alloc(0);

function writeJson(obj) {
  if (!obj) return;
  process.stdout.write(JSON.stringify(obj) + "\n");
}

function processChunk() {
  while (buffer.length > 0) {
    // Skip leading CR/LF whitespace between messages
    let start = 0;
    while (start < buffer.length && (buffer[start] === 0x0a || buffer[start] === 0x0d || buffer[start] === 0x20)) {
      start++;
    }
    if (start > 0) {
      buffer = buffer.subarray(start);
    }
    if (buffer.length === 0) break;

    const preview = buffer.subarray(0, Math.min(buffer.length, 32)).toString("utf8");
    if (/^Content-Length:/i.test(preview)) {
      const sepIdx = buffer.indexOf("\r\n\r\n");
      if (sepIdx === -1) break;
      const header = buffer.subarray(0, sepIdx).toString("utf8");
      const m = header.match(/Content-Length:\s*(\d+)/i);
      const len = m ? Number(m[1]) : 0;
      const bodyStart = sepIdx + 4;
      if (buffer.length < bodyStart + len) break;
      const rawJson = buffer.subarray(bodyStart, bodyStart + len).toString("utf8");
      buffer = buffer.subarray(bodyStart + len);
      const reply = handleRpcPayload(rawJson);
      if (reply) {
        const bodyBuf = Buffer.from(JSON.stringify(reply), "utf8");
        process.stdout.write(`Content-Length: ${bodyBuf.length}\r\n\r\n`);
        process.stdout.write(bodyBuf);
      }
      continue;
    }

    const nlIdx = buffer.indexOf(0x0a);
    if (nlIdx === -1) break;
    const line = buffer.subarray(0, nlIdx).toString("utf8").trim();
    buffer = buffer.subarray(nlIdx + 1);
    if (!line) continue;
    const reply = handleRpcPayload(line);
    writeJson(reply);
  }
}

process.stdin.on("data", (chunk) => {
  buffer = Buffer.concat([buffer, Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)]);
  processChunk();
});

process.stdin.resume();
