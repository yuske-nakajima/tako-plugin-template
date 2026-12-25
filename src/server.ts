import { createServer } from "node:http";
import { createPluginRuntime } from "@yuske-nakajima/tako-plugin-kit/runtime";
import { readPage, VERSION } from "./package-info.js";

/** tako の画面だけに、枠に入れることを許す。 */
const FRAME_ANCESTORS = "frame-ancestors http://127.0.0.1:* http://localhost:*";

/** 右のペインの画面を返すサーバーを動かす。 */
export async function startServer(): Promise<void> {
  const runtime = createPluginRuntime({ version: VERSION });
  const pane = await readPage("pane");
  const server = createServer((request, response) => {
    if (runtime.handleHealth(request, response)) return;
    if (request.method === "GET" && request.url?.split("?")[0] === "/pane") {
      response
        .writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "content-security-policy": FRAME_ANCESTORS,
        })
        .end(pane);
      return;
    }
    response.writeHead(404).end();
  });
  await runtime.listen(server);
}
