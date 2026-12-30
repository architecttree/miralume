import "miralume/elements";

const docs = { gripper: "物をつかむ", wheel: "床の上を進む" };

/** @param {HTMLElement} canvas */
export function start(canvas) {
  const sight = canvas.querySelector("miralume-sight");
  const title = canvas.querySelector("miralume-title");
  const said = canvas.querySelector(".said");
  if (!sight || !title || !said) return;

  canvas.addEventListener("click", (event) => {
    const target = /** @type {HTMLElement} */ (event.target);
    const node = target.closest(".node");
    if (node) {
      title.setAttribute("name", node.textContent ?? "");
      title.textContent = docs[/** @type {keyof typeof docs} */ (node.id)];
      sight.setAttribute("for", node.id); // 滑るように移る
    } else if (target === canvas) sight.removeAttribute("for"); // 消える
  });

  canvas.addEventListener("miralume-pick", (event) => {
    const { target, slot, value } = event.detail;
    said.textContent = `${target.id} の ${slot}: ${value}`;
  });
}
