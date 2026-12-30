import { screen } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import "./elements.ts";

/** Puts `html` in a canvas of 1000 by 800 with two nodes, a and b. */
function page(html: string) {
  document.body.innerHTML = `<style>miralume-form { display: none }</style>
    <div id="canvas" style="position: relative">
    <div id="a"></div><div id="b"></div>${html}</div>`;
  const canvas = document.getElementById("canvas")!;
  Object.defineProperties(canvas, {
    clientWidth: { value: 1000 },
    clientHeight: { value: 800 },
  });
  put("a", 300);
  put("b", 600);
  const events: [string, unknown][] = [];
  for (const type of ["pick", "add", "open-change"])
    canvas.addEventListener(`miralume-${type}`, (e) =>
      events.push([type, (e as CustomEvent).detail]),
    );
  return { canvas, events, sight: document.querySelector("miralume-sight")! };
}

const el = (id: string) => document.getElementById(id)!;
const put = (id: string, x: number, w = 100) => {
  el(id).getBoundingClientRect = () => new DOMRect(x, 300, w, w && 60);
};
const frame = () =>
  new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
const SIGHT = ".target-sight:not(.leaving)";
const drawn = () => document.querySelector<HTMLElement>(SIGHT);

test("a menu written in HTML opens, and tells what is picked", async () => {
  const user = userEvent.setup();
  const { events } = page(`
    <miralume-sight for="a" label="Selected">
      <miralume-title slot="leader" name="Camera" details="Details">Takes
        pictures</miralume-title>
      <miralume-menu slot="right" label="Connect" data-tour="connect">
        <button value="push" data-count="2" data-count-label="2 parts">push</button>
        <button value="pull">pull</button>
      </miralume-menu>
      <miralume-button slot="left" label="Run" value="run"></miralume-button>
    </miralume-sight>`);
  await frame();
  expect(screen.getByRole("group", { name: "Selected" })).toBe(drawn());
  expect(screen.getByRole("note")).toHaveAccessibleName(
    "Camera: Takes pictures",
  );
  const connect = screen.getByRole("button", { name: "Connect" });
  expect(connect).toHaveAttribute("data-tour", "connect");
  const target = el("a");
  await user.click(screen.getByRole("button", { name: "Details" }));
  await user.click(screen.getByRole("button", { name: "Run" }));
  await user.click(connect);
  expect(screen.getByRole("menuitem", { name: "push" })).toHaveTextContent(
    "push2",
  );
  await user.click(screen.getByRole("menuitem", { name: "pull" }));
  expect(events).toEqual([
    ["pick", { slot: "leader", value: "details", target }],
    ["pick", { slot: "left", value: "run", target }],
    ["open-change", { slot: "right", open: true }],
    ["open-change", { slot: "right", open: false }],
    ["pick", { slot: "right", value: "pull", target }],
  ]);
});

test("a form written in HTML adds a name, a type and a kind", async () => {
  const user = userEvent.setup();
  const { events } = page(`
    <miralume-sight for="a">
      <miralume-form slot="left" label="Attribute" other-label="other…">
        <option value="i">Integer</option>
        <option value="r" selected>Real</option>
        <button value="in" data-suffix="→">in</button>
        <button value="out">out</button>
      </miralume-form>
    </miralume-sight>`);
  await frame();
  await user.click(screen.getByRole("button", { name: "Attribute" }));
  expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
    "None",
    "Integer",
    "Real",
    "other…",
  ]);
  await user.click(screen.getByRole("button", { name: "out" }));
  await user.keyboard("speed{Enter}");
  expect(events.at(-1)).toEqual([
    "add",
    {
      slot: "left",
      name: "speed",
      type: "r",
      typed: "",
      mode: "out",
      target: el("a"),
    },
  ]);
});

test("it follows its target, goes to another, and leaves with it", async () => {
  const { canvas, sight } = page(
    `<miralume-sight for="a"></miralume-sight>`,
  );
  await frame();
  const at = () => drawn()?.style.getPropertyValue("--cx");
  expect(at()).toBe("350px");
  put("a", 320);
  await frame();
  expect(at()).toBe("370px");
  sight.setAttribute("for", "b");
  await frame();
  expect(at()).toBe("650px");
  expect(drawn()).toHaveAttribute("data-sight-node", "b");
  // Not shown.
  put("b", 0, 0);
  await frame();
  expect(drawn()).toBeNull();
  put("b", 500);
  await frame();
  expect(at()).toBe("550px");
  el("b").remove();
  await frame();
  expect(drawn()).toBeNull();
  sight.target = el("a");
  await frame();
  expect(at()).toBe("370px");
  sight.remove();
  await frame();
  expect(drawn()).toBeNull();
  // It fades where it was.
  expect(canvas.lastElementChild).toHaveClass("leaving");
});

test("parts put in, changed or taken out later are drawn", async () => {
  const user = userEvent.setup();
  const { sight } = page(`<miralume-sight for="a"></miralume-sight>`);
  await frame();
  expect(screen.queryByRole("button")).toBeNull();
  sight.insertAdjacentHTML(
    "beforeend",
    `<miralume-menu slot="right" label="Connect"><button value="x">x</button></miralume-menu>`,
  );
  await frame();
  await user.click(screen.getByRole("button", { name: "Connect" }));
  const menu = sight.querySelector("miralume-menu")!;
  menu.querySelector("button")!.textContent = "changed";
  await frame();
  // Still open: the sight is the same one.
  screen.getByRole("menuitem", { name: "changed" });
  menu.remove();
  await frame();
  expect(screen.queryByRole("button")).toBeNull();
});

test("moved within the page, it is drawn again", async () => {
  const { canvas, sight } = page(`<miralume-sight for="a"></miralume-sight>`);
  await frame();
  canvas.prepend(sight);
  await frame();
  expect(document.querySelectorAll(SIGHT)).toHaveLength(1);
});

test("a part where it does not go is told, and left out", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  page(`<miralume-sight for="a">
    <miralume-form slot="right" label="F"></miralume-form>
    <miralume-button slot="left" label="One"></miralume-button>
    <miralume-button slot="left" label="Two"></miralume-button>
  </miralume-sight>`);
  await frame();
  expect(warn.mock.calls.flat()).toEqual([
    'miralume: <miralume-form> does not go in the slot "right"',
    'miralume: the slot "left" takes one part',
  ]);
  expect(screen.getAllByRole("button")).toHaveLength(1);
  warn.mockRestore();
});
