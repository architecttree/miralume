import { h, Root } from "./dom.ts";

const list = (keys: string[]) => keys.map((key) => h("i", { key }, [key]));

test("what is still there is kept, in the new order", () => {
  const el = document.createElement("div");
  const root = new Root(el);
  root.render({}, list(["a", "b", "c"]));
  const [a, b, c] = [...el.children];
  root.render({}, list(["c", "x", "a"]));
  expect(el.textContent).toBe("cxa");
  expect(el.children[0]).toBe(c);
  expect(el.children[2]).toBe(a);
  expect(el.contains(b!)).toBe(false);
});

test("what it has not drawn is left alone", () => {
  const el = document.createElement("div");
  el.innerHTML = "<b>mine</b>";
  const root = new Root(el);
  root.render({}, list(["a"]));
  root.render({}, list(["b", "a", "a"]));
  expect(el.textContent).toBe("minebaa");
  root.clear();
  expect(el.innerHTML).toBe("<b>mine</b>");
});

test("attributes, handlers and styles are taken back", () => {
  const el = document.createElement("div");
  const root = new Root(el);
  const onclick = vi.fn();
  root.render({}, [
    h("button", {
      onclick,
      disabled: false,
      "aria-expanded": false,
      style: { top: 4, "--n": 2 },
    }),
  ]);
  const button = el.firstElementChild as HTMLButtonElement;
  button.click();
  expect(onclick).toHaveBeenCalledTimes(1);
  expect(button).toBeEnabled();
  expect(button).toHaveAttribute("aria-expanded", "false");
  expect(button.style.top).toBe("4px");
  expect(button.style.getPropertyValue("--n")).toBe("2");
  root.render({}, [h("button")]);
  button.click();
  expect(onclick).toHaveBeenCalledTimes(1);
  expect(button.getAttribute("aria-expanded")).toBeNull();
  expect(button.style.top).toBe("");
});
