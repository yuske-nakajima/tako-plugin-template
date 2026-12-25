import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
  type McpUiHostContext,
} from "@modelcontextprotocol/ext-apps";

const app = new App({ name: "tako-example", version: "1.0.0" });

function applyContext({ theme, styles }: Partial<McpUiHostContext>) {
  if (theme) applyDocumentTheme(theme);
  if (styles?.variables) applyHostStyleVariables(styles.variables);
}

app.addEventListener("hostcontextchanged", applyContext);
app.addEventListener("toolresult", ({ structuredContent }) => {
  const { text = "" } = (structuredContent ?? {}) as { text?: string };
  const output = document.querySelector("#text");
  if (output) output.textContent = text;
});

// 押すと、利用者のメッセージとして会話に入る
document.querySelector("#reply")?.addEventListener("click", () => {
  void app.sendMessage({
    role: "user",
    content: [
      { type: "text", text: "Rephrase the message and show it again." },
    ],
  });
});

await app.connect();
applyContext(app.getHostContext() ?? {});
