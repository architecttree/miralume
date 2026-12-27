import { Sight } from "miralume";

const docs = { lidar: "周りまでの距離を測る", locator: "自分の位置を求める" };

/** @param {HTMLElement} canvas */
export function start(canvas) {
  /** @type {Sight | null} */
  let sight = null;
  /** @type {HTMLElement | null} */
  let on = canvas.querySelector("#lidar");

  /** @param {HTMLElement} node */
  const optionsFor = (node) => ({
    id: node.id,
    // 囲む場所。左上を原点にした、画面上の座標。
    rect: {
      x: node.offsetLeft,
      y: node.offsetTop,
      w: node.offsetWidth,
      h: node.offsetHeight,
    },
    view: { w: canvas.clientWidth, h: canvas.clientHeight },
    narrow: canvas.clientWidth < 600,
    title: {
      name: node.textContent ?? "",
      doc: docs[/** @type {keyof typeof docs} */ (node.id)],
    },
    labels: { sight: "選択中" },
  });

  const draw = () => {
    if (!on) {
      sight?.destroy(); // 消える動きをしてから、いなくなる
      sight = null;
    } else if (sight) sight.update(optionsFor(on)); // 滑るように移る
    else sight = new Sight(canvas, optionsFor(on));
  };

  /** @param {MouseEvent} event */
  const onClick = (event) => {
    const target = /** @type {HTMLElement} */ (event.target);
    const node = /** @type {HTMLElement | null} */ (target.closest(".node"));
    if (node) on = node;
    else if (target === canvas) on = null;
    else return;
    draw();
  };
  canvas.addEventListener("click", onClick);
  // 図の大きさが変わったら、描き直す。初めにも 1 度呼ばれる。
  const observer = new ResizeObserver(draw);
  observer.observe(canvas);

  return () => {
    canvas.removeEventListener("click", onClick);
    observer.disconnect();
    sight?.destroy();
  };
}
