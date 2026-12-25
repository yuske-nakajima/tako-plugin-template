import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";
import { readPage, VERSION } from "./package-info.js";

const MESSAGE_URI = "ui://example/message.html";
const MESSAGE_MIME_TYPE = "text/html;profile=mcp-app";

export function createMcpServer(): McpServer {
  const server = new McpServer({ name: "tako-example", version: VERSION });

  server.registerTool(
    "show_message",
    {
      title: "Show a message",
      description: "Shows a message to the user in a view.",
      inputSchema: z.object({
        text: z.string().describe("The message to show"),
      }),
      outputSchema: z.object({ text: z.string() }),
      annotations: { readOnlyHint: true },
      _meta: { ui: { resourceUri: MESSAGE_URI } },
    },
    async ({ text }) => ({
      // 画面を出せないターミナルでは、この文だけが使われる
      content: [{ type: "text", text: `Message: ${text}` }],
      structuredContent: { text },
    }),
  );

  server.registerResource(
    "message",
    MESSAGE_URI,
    { mimeType: MESSAGE_MIME_TYPE },
    async () => ({
      contents: [
        {
          uri: MESSAGE_URI,
          mimeType: MESSAGE_MIME_TYPE,
          text: await readPage("message"),
        },
      ],
    }),
  );
  return server;
}

/** Claude Code と tako が、別々のプロセスとして起動する。両方で使う状態を変数に持たない。 */
export async function startMcp(): Promise<void> {
  await createMcpServer().connect(new StdioServerTransport());
}
