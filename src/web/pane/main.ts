import {
  listenTakoInit,
  listenTakoPoint,
  showTakoHighlight,
} from "@yuske-nakajima/tako-plugin-kit";

// 指し示せる対象は section の id。変えたら skills/example/SKILL.md も合わせる
function findTarget(target: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(
    `section[id="${CSS.escape(target)}"]`,
  );
}

listenTakoInit(({ sessionId }) => {
  const output = document.querySelector("#session-id");
  if (output) output.textContent = sessionId ?? "No session is open.";
});

listenTakoPoint({
  "example.navigate": ({ target }) => {
    const element = findTarget(target);
    element?.scrollIntoView({ block: "center" });
    return element !== null;
  },
  "example.highlight": ({ target, style, message }) => {
    const element = findTarget(target);
    if (!element) return false;
    showTakoHighlight(element, { style, message });
    return true;
  },
});
