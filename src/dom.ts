/**
 * The little the parts need to draw themselves: a description of elements,
 * and a `Root` that changes the page to match it, keeping the elements that
 * are still there. They must be kept: an element made anew would play its
 * opening animation again, and lose its focus and what is typed in it.
 */
import { leaveGhost, motionAllowed } from "./motion.ts";

export type Style = Record<string, string | number | undefined>;

export type Props = {
  /** Tells it from its siblings as they come and go; else its place does. */
  key?: string;
  class?: string;
  /** By their CSS names; a number is in pixels, but for `--` ones. */
  style?: Style;
  /** Called once it is on the page. What it returns is called as it goes. */
  mount?: (el: Element) => void | (() => void);
  /** How long it stays for its closing animation, in ms (`leaveGhost`). */
  leave?: number | (() => number);
  /** `on...` in lower case is a handler, the rest are attributes. */
  [name: string]: unknown;
};

export type Child = VNode | string | false | null | undefined;

export type VNode = {
  tag: string;
  props: Props;
  /** Null when something else looks after what is in it. */
  children: Child[] | null;
};

export function h(
  tag: string,
  props: Props = {},
  children: Child[] | null = [],
): VNode {
  return { tag, props, children };
}

type Kept = {
  key: string;
  vnode: VNode | string;
  node: Element | Text;
  children: Kept[];
  unmount?: () => void;
};

const SVG = "http://www.w3.org/2000/svg";
const OWN = new Set(["key", "mount", "leave"]);

/** Draws in `el`, and nothing in it that it has not drawn is touched. */
export class Root<T extends Element = Element> {
  readonly el: T;
  private props: Props = {};
  private kept: Kept[] = [];

  constructor(el: T) {
    this.el = el;
  }

  render(props: Props, children: Child[]) {
    const mounts: (() => void)[] = [];
    setProps(this.el, this.props, props);
    this.props = props;
    this.kept = patch(this.el, this.kept, children, mounts);
    for (const mount of mounts) mount();
  }

  /** Takes off what it has drawn, with its closing animations; see
   * `leaveGhost` for `within`. */
  clear(within?: Element) {
    for (const kept of this.kept) remove(kept, within);
    this.kept = [];
  }
}

function patch(
  parent: Element,
  old: Kept[],
  children: Child[],
  mounts: (() => void)[],
): Kept[] {
  const before = new Map(old.map((kept, at) => [kept.key, { kept, at }]));
  const next: Kept[] = [];
  const used = new Set<string>();
  const moved = new Set<Kept>();
  let lastAt = -1;
  children.forEach((child, i) => {
    if (child === null || child === undefined || child === false) return;
    let key =
      typeof child !== "string" && child.props.key !== undefined
        ? `k:${child.props.key}`
        : `i:${i}`;
    // Two of the same key are still two.
    if (used.has(key)) key += `:${i}`;
    used.add(key);
    const was = before.get(key);
    if (was && sameKind(was.kept.vnode, child)) {
      before.delete(key);
      update(was.kept, child, mounts);
      if (was.at < lastAt) moved.add(was.kept);
      else lastAt = was.at;
      next.push(was.kept);
    } else {
      const made = create(key, child, parent, mounts);
      moved.add(made);
      next.push(made);
    }
  });
  for (const { kept } of before.values()) remove(kept);
  // Only what is new or out of order is put in: an element put in again
  // would lose its focus and start its animations over.
  let last: Node | null = null;
  next.forEach((kept, i) => {
    if (moved.has(kept)) {
      const after: Node | null = last
        ? last.nextSibling
        : (next.slice(i + 1).find((k) => !moved.has(k))?.node ?? null);
      parent.insertBefore(kept.node, after);
    }
    last = kept.node;
  });
  return next;
}

function sameKind(a: VNode | string, b: VNode | string): boolean {
  return typeof a === "string" || typeof b === "string"
    ? typeof a === typeof b
    : a.tag === b.tag;
}

function create(
  key: string,
  vnode: VNode | string,
  parent: Element,
  mounts: (() => void)[],
): Kept {
  if (typeof vnode === "string")
    return { key, vnode, node: document.createTextNode(vnode), children: [] };
  const node =
    vnode.tag === "svg" || parent.namespaceURI === SVG
      ? document.createElementNS(SVG, vnode.tag)
      : document.createElement(vnode.tag);
  setProps(node, {}, vnode.props);
  const kept: Kept = { key, vnode, node, children: [] };
  if (vnode.children) kept.children = patch(node, [], vnode.children, mounts);
  const { mount } = vnode.props;
  if (mount)
    mounts.push(() => {
      kept.unmount = mount(node) ?? undefined;
    });
  return kept;
}

function update(kept: Kept, vnode: VNode | string, mounts: (() => void)[]) {
  const was = kept.vnode;
  kept.vnode = vnode;
  if (typeof vnode === "string" || typeof was === "string") {
    if (was !== vnode) (kept.node as Text).data = vnode as string;
    return;
  }
  const node = kept.node as Element;
  setProps(node, was.props, vnode.props);
  if (vnode.children)
    kept.children = patch(node, kept.children, vnode.children, mounts);
}

function remove(kept: Kept, within?: Element) {
  unmount(kept);
  if (typeof kept.vnode !== "string") {
    const { leave } = kept.vnode.props;
    const ms = typeof leave === "function" ? leave() : (leave ?? 0);
    if (ms > 0 && motionAllowed()) leaveGhost(kept.node as Element, ms, within);
  }
  kept.node.remove();
}

function unmount(kept: Kept) {
  kept.unmount?.();
  kept.children.forEach(unmount);
}

function setProps(el: Element, was: Props, now: Props) {
  for (const name of new Set([...Object.keys(was), ...Object.keys(now)])) {
    if (OWN.has(name)) continue;
    const value = now[name];
    if (name === "style")
      setStyle((el as HTMLElement | SVGElement).style, was.style, now.style);
    else if (name === "value") {
      // Set only when it differs: the cursor would jump to the end.
      const input = el as HTMLInputElement;
      if (input.value !== value) input.value = String(value ?? "");
    } else if (name.startsWith("on"))
      (el as unknown as Record<string, unknown>)[name] = value ?? null;
    else if (was[name] !== value) setAttribute(el, name, value);
  }
}

function setAttribute(el: Element, name: string, value: unknown) {
  // `aria-expanded="false"` says something; `disabled="false"` disables.
  const text =
    typeof value === "boolean" && !name.startsWith("aria-")
      ? value
        ? ""
        : null
      : (value ?? null);
  if (text === null) el.removeAttribute(name);
  else el.setAttribute(name, String(text));
}

function setStyle(
  style: CSSStyleDeclaration,
  was: Style = {},
  now: Style = {},
) {
  for (const name of new Set([...Object.keys(was), ...Object.keys(now)])) {
    const value = now[name];
    if (was[name] === value) continue;
    if (value === undefined) style.removeProperty(name);
    else
      style.setProperty(
        name,
        typeof value === "number" && !name.startsWith("--")
          ? `${value}px`
          : String(value),
      );
  }
}
