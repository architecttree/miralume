import "miralume/elements";

const docs = { motor: "車輪を回す", battery: "電気をためる" };

/** @param {HTMLElement} canvas */
export function start(canvas) {
  const sight = canvas.querySelector("miralume-sight");
  const title = canvas.querySelector("miralume-title");
  const gauge = canvas.querySelector("miralume-gauge");
  const speed = canvas.querySelector("input");
  const props = canvas.querySelector(".props");
  if (!sight || !title || !gauge || !speed || !props) return;

  canvas.addEventListener("click", (event) => {
    const target = /** @type {HTMLElement} */ (event.target);
    const node = target.closest(".node");
    if (node) sight.setAttribute("for", node.id);
    else if (target === canvas) sight.removeAttribute("for");
  });

  // 照準が移ったら、引き出し線とパネルの中身を書き換える。
  canvas.addEventListener("miralume-target", (event) => {
    const { target } = event.detail;
    if (!target) return;
    const doc = docs[/** @type {keyof typeof docs} */ (target.id)];
    title.setAttribute("name", target.textContent ?? "");
    title.textContent = doc;
    props.textContent = `${target.textContent}: ${doc}`;
  });

  // 小窓の中身は、ふつうの HTML と同じように扱える。
  speed.addEventListener("input", () => {
    gauge.setAttribute("value", String(speed.valueAsNumber / 100));
  });
}
