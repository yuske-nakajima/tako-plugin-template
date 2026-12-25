import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import { expect, it } from "vitest";
import { createMcpServer } from "../src/mcp.js";

it("show_message が、ターミナル向けの文と、画面に渡す値を返す", async () => {
  const [near, far] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "1.0.0" });
  await createMcpServer().connect(far);
  await client.connect(near);
  try {
    const { tools } = await client.listTools();
    expect(tools).toMatchObject([
      {
        name: "show_message",
        _meta: { ui: { resourceUri: expect.stringMatching(/^ui:/) } },
      },
    ]);
    const result = await client.callTool({
      name: "show_message",
      arguments: { text: "hello" },
    });
    expect(result).toMatchObject({
      content: [{ type: "text", text: "Message: hello" }],
      structuredContent: { text: "hello" },
    });
  } finally {
    await client.close();
  }
});
