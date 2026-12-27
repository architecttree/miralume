import { screen } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { Drum, HudFrame, Sight, type SightOptions } from "./index.ts";

const canvas = () => {
  const el = document.createElement("div");
  document.body.replaceChildren(el);
  return el;
};

const options = (more: Partial<SightOptions> = {}): SightOptions => ({
  id: "p",
  rect: { x: 400, y: 300, w: 100, h: 60 },
  view: { w: 1000, h: 800 },
  labels: {
    sight: "Selected",
    form: {
      name: "Name",
      type: "Type",
      none: "none",
      other: "other…",
      typeName: "Type name",
      add: "Add",
      modes: "What",
    },
  },
  ...more,
});

test("a menu opens, picks and closes without React", async () => {
  const user = userEvent.setup();
  const onPick = vi.fn();
  const onOpenChange = vi.fn();
  const el = canvas();
  const sight = new Sight(
    el,
    options({
      onOpenChange,
      right: {
        kind: "menu",
        label: "Connect",
        title: "Connect",
        icon: "M5 12h14",
        items: [
          { key: "push", label: "push" },
          { key: "pull", label: "pull" },
        ],
        onPick,
      },
    }),
  );
  await user.click(screen.getByRole("button", { name: "Connect" }));
  const push = screen.getByRole("menuitem", { name: "push" });
  expect(push).toHaveFocus();
  // Panned, the menu is the same one: it keeps its focus.
  sight.update({ rect: { x: 380, y: 300, w: 100, h: 60 } });
  expect(screen.getByRole("menuitem", { name: "push" })).toBe(push);
  expect(push).toHaveFocus();
  await user.keyboard("{ArrowDown}{Enter}");
  expect(onPick).toHaveBeenCalledWith("pull");
  expect(screen.queryByRole("menu")).toBeNull();
  expect(onOpenChange.mock.calls).toEqual([["right"], [null]]);
  sight.destroy();
  expect(el).toBeEmptyDOMElement();
});

test("a form keeps what is typed as the sight changes, and adds it", async () => {
  const user = userEvent.setup();
  const onAdd = vi.fn();
  const sight = new Sight(
    canvas(),
    options({
      left: {
        kind: "form",
        label: "Attribute",
        icon: "M5 12h14",
        types: [{ key: "r", label: "Real" }],
        initial: "r",
        other: true,
        onAdd,
      },
    }),
  );
  await user.click(screen.getByRole("button", { name: "Attribute" }));
  await user.keyboard("speed");
  sight.update({ rect: { x: 380, y: 300, w: 100, h: 60 } });
  expect(screen.getByLabelText("Name")).toHaveValue("speed");
  await user.click(screen.getByRole("button", { name: "Add" }));
  expect(onAdd).toHaveBeenLastCalledWith("speed", "r", "", undefined);
  expect(screen.getByLabelText("Name")).toHaveValue("");
  await user.keyboard("mode");
  screen.getByRole("listbox", { name: "Type" }).focus();
  await user.keyboard("{ArrowDown}");
  await user.type(screen.getByLabelText("Type name"), "Mode{Enter}");
  expect(onAdd).toHaveBeenLastCalledWith("mode", null, "Mode", undefined);
  // On another node it is another sight: the form goes.
  sight.update({ id: "q" });
  expect(screen.queryByLabelText("Name")).toBeNull();
  sight.destroy();
});

test("with no room on either side, the leader line folds back over it", () => {
  const sight = new Sight(
    canvas(),
    options({
      rect: { x: 85, y: 280, w: 220, h: 120 },
      view: { w: 390, h: 664 },
      narrow: true,
      title: { name: "Camera" },
    }),
  );
  expect(screen.getByRole("note")).toHaveClass("sight-leader-fold");
  sight.update({ rect: { x: 20, y: 280, w: 40, h: 40 } });
  expect(screen.getByRole("note")).not.toHaveClass("sight-leader-fold");
  sight.destroy();
});

test("two sights in one canvas leave each other alone", () => {
  const el = canvas();
  const one = new Sight(el, options({ id: "1" }));
  const two = new Sight(el, options({ id: "2", title: { name: "Two" } }));
  one.update({ rect: { x: 0, y: 0, w: 10, h: 10 } });
  expect(el.querySelectorAll(".target-sight")).toHaveLength(2);
  one.destroy();
  expect(el.querySelector("[data-sight-node='1']")).toBeNull();
  expect(screen.getByRole("note")).toHaveAccessibleName("Two");
  two.destroy();
  expect(el).toBeEmptyDOMElement();
});

test("a drum turns by itself, or waits when it is controlled", async () => {
  const user = userEvent.setup();
  const items = ["a", "b"].map((key) => ({ key, label: key }));
  const onChange = vi.fn();
  const drum = new Drum(canvas(), { label: "D", items, index: 0, onChange });
  await user.click(screen.getByRole("option", { name: "b" }));
  expect(onChange).toHaveBeenCalledWith(1);
  expect(drum.index).toBe(1);
  drum.update({ index: 0, controlled: true });
  await user.click(screen.getByRole("option", { name: "b" }));
  expect(onChange).toHaveBeenCalledTimes(2);
  expect(drum.index).toBe(0);
});

test("a drum replaced by another chooses nothing more", () => {
  // As React's StrictMode does: the first one's reel is off the page, back
  // at the top, when the scroll of its first place comes.
  const el = canvas();
  const items = ["a", "b"].map((key) => ({ key, label: key }));
  const onChange = vi.fn();
  const make = () => new Drum(el, { label: "D", items, index: 1, onChange });
  make();
  const reel = el.querySelector(".sight-drum-reel")!;
  const drum = make();
  reel.scrollTop = 0;
  reel.dispatchEvent(new Event("scroll"));
  expect(onChange).not.toHaveBeenCalled();
  expect(drum.index).toBe(1);
});

test("a frame is taken off its panel", () => {
  const panel = canvas();
  const frame = new HudFrame(panel, { side: "left", open: true });
  expect(panel.querySelector("svg.hud-frame")).not.toBeNull();
  frame.destroy();
  expect(panel).toBeEmptyDOMElement();
});
