import { screen } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import "./elements.ts";

const frame = () =>
  new Promise((done) => requestAnimationFrame(() => setTimeout(done)));

function page(more = "") {
  document.body.innerHTML = `<div id="canvas" style="position: relative">
    <div id="a"></div><div id="b"></div>${more}
    <miralume-dock side="right" label="Right" close-label="Close it">
      <miralume-tab name="props" label="Properties"><input id="size"></miralume-tab>
      <miralume-tab name="issues" label="Issues" count="3"><p>None</p></miralume-tab>
    </miralume-dock></div>`;
  const canvas = document.getElementById("canvas")!;
  Object.defineProperties(canvas, {
    clientWidth: { value: 1000 },
    clientHeight: { value: 800 },
  });
  for (const [id, x] of [["a", 300], ["b", 600]] as const)
    document.getElementById(id)!.getBoundingClientRect = () =>
      new DOMRect(x, 300, 100, 60);
  const events: unknown[] = [];
  for (const type of ["miralume-open-change", "miralume-target"])
    canvas.addEventListener(type, (e) =>
      events.push((e as CustomEvent).detail),
    );
  return { canvas, events, dock: document.querySelector("miralume-dock")! };
}

const tab = (name: string) => screen.getByRole("tab", { name });

test("a tab opens the panel, changes it, and closes it", async () => {
  const user = userEvent.setup();
  const { dock, events } = page();
  const input = document.getElementById("size");
  expect(dock.open).toBeNull();
  await user.click(tab("Properties"));
  expect(dock.open).toBe("props");
  expect(input!.parentElement).toHaveAttribute("data-shown");
  await user.click(tab("Issues3"));
  expect(tab("Issues3")).toHaveAttribute("aria-selected", "true");
  expect(input!.parentElement).not.toHaveAttribute("data-shown");
  await user.click(tab("Issues3"));
  expect(dock.open).toBeNull();
  // What is in it is never moved nor made again.
  expect(document.getElementById("size")).toBe(input);
  expect(events).toEqual([
    { tab: "props", open: true },
    { tab: "props", open: false },
    { tab: "issues", open: true },
    { tab: "issues", open: false },
  ]);
});

test("the arrow keys go round the tabs, and Escape closes", async () => {
  const user = userEvent.setup();
  const { dock } = page();
  tab("Properties").focus();
  await user.keyboard("{ArrowLeft}");
  expect(tab("Issues3")).toHaveFocus();
  await user.keyboard("{Enter}");
  screen.getByRole("button", { name: "Close it" }).focus();
  await user.keyboard("{Escape}");
  expect(dock.open).toBeNull();
  expect(tab("Issues3")).toHaveFocus();
  dock.open = "props";
  await user.type(document.getElementById("size")!, "1{Escape}");
  // In a field, Escape is the field's.
  expect(dock.open).toBe("props");
});

test("the sight opens a tab, and tells what it is on", async () => {
  const user = userEvent.setup();
  const { dock, events } = page(`<miralume-sight for="a">
    <miralume-title slot="leader" name="A" details="Details" opens="props"></miralume-title>
    <miralume-menu slot="right" label="More">
      <button value="i" data-opens="issues">Issues</button>
    </miralume-menu></miralume-sight>`);
  const [a, b] = ["a", "b"].map((id) => document.getElementById(id));
  await frame();
  await user.click(screen.getByRole("button", { name: "Details" }));
  expect(dock.open).toBe("props");
  await frame();
  // It shows: no button to it.
  expect(screen.queryByRole("button", { name: "Details" })).toBeNull();
  await user.click(screen.getByRole("button", { name: "More" }));
  await user.click(screen.getByRole("menuitem", { name: "Issues" }));
  expect(dock.open).toBe("issues");
  await frame();
  screen.getByRole("button", { name: "Details" });
  events.length = 0;
  const sight = document.querySelector("miralume-sight")!;
  sight.setAttribute("for", "b");
  await frame();
  sight.removeAttribute("for");
  await frame();
  expect(events).toEqual([
    { target: b, previous: a },
    { target: null, previous: b },
  ]);
  // Going elsewhere leaves the panel as it is.
  expect(dock.open).toBe("issues");
});
