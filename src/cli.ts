#!/usr/bin/env node
import { startMcp } from "./mcp.js";
import { startServer } from "./server.js";

const COMMANDS: Record<string, () => Promise<void>> = {
  // 宣言の server が動かす。tako が起動の引数を後ろに足す
  server: startServer,
  // .mcp.json が動かす
  mcp: startMcp,
};

const command = COMMANDS[process.argv[2] ?? ""];
if (command) await command();
else {
  console.error("使い方: tako-example <server | mcp>");
  process.exitCode = 2;
}
