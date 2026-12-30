import { h, type Child } from "./dom.ts";
import { Drum, type DrumItem } from "./Drum.ts";
import { panelPlace, type SightGeometry, type SightSlot } from "./geometry.ts";
import { SIGHT_MENU_LEAVE_MS } from "./motion.ts";
import type { SightForm, SightFormLabels } from "./types.ts";

const OTHER = "other";
/** The attribute form's size, about (styles.css). */
const FORM_WIDTH = 330;
const FORM_HEIGHT = 170;

export type FormOptions = {
  g: SightGeometry;
  view: { w: number; h: number };
  narrow: boolean;
  labels: SightFormLabels;
  form: SightForm;
  /** The button it is wired to. */
  from: SightSlot;
};

/** A name, and the type turned up on a drum like a slot machine's reel;
 * Enter adds the attribute and empties the name for the next one. It
 * remembers what is typed; `Sight` draws what `view` describes. */
export class SightFormPanel {
  private options: FormOptions;
  private readonly redraw: () => void;
  private index: number;
  private name = "";
  private typeName = "";
  private mode: string | undefined;
  private input: HTMLInputElement | null = null;
  private drum: Drum | null = null;

  constructor(options: FormOptions, redraw: () => void) {
    this.options = options;
    this.redraw = redraw;
    this.index = Math.max(
      0,
      this.items().findIndex((i) => i.key === options.form.initial),
    );
    this.mode = options.form.modes?.[0]?.key;
  }

  private items(): DrumItem[] {
    const { form, labels } = this.options;
    return [
      { key: "", label: labels.none },
      ...form.types,
      ...(form.other ? [{ key: OTHER, label: labels.other }] : []),
    ];
  }

  private focus() {
    this.input?.focus({ preventScroll: true });
  }

  private submit = (event: Event) => {
    event.preventDefault();
    const { types, other, onAdd } = this.options.form;
    const name = this.name.trim();
    if (!name) return;
    const type = types.length > 0 || other ? this.items()[this.index]!.key : "";
    const { typeName, mode } = this;
    this.name = "";
    this.redraw();
    this.focus();
    if (other && type === OTHER) onAdd(name, null, typeName.trim(), mode);
    else onAdd(name, type, "", mode);
  };

  /** What to draw: beside the ring its wire and the form, on a phone the
   * form alone, to go in a sheet. */
  view(options: FormOptions): Child[] {
    this.options = options;
    const { g, view, narrow, labels, form, from } = options;
    const { label, types, other, modes } = form;
    const items = this.items();
    this.index = Math.min(this.index, items.length - 1);
    const chosen = items[this.index]!;
    const typed = other && chosen.key === OTHER;
    const suffix = modes?.find((m) => m.key === this.mode)?.suffix ?? "";
    // A name alone: nothing to type it by.
    const drum = types.length > 0 || other;
    const type = typed ? this.typeName || "…" : chosen.key ? chosen.label : "";
    // Beside the ring, wired to its button.
    const size = { w: FORM_WIDTH, h: FORM_HEIGHT };
    const place = panelPlace(g, size, view, from);
    this.drum?.update({ label: labels.type, items });
    return [
      // Closed, the form and its wire go as they came, backwards; on a
      // phone the sheet does.
      !narrow &&
        h(
          "svg",
          {
            key: "form-wire",
            class: "sight-wires",
            "aria-hidden": "true",
            leave: SIGHT_MENU_LEAVE_MS,
          },
          [
            h("path", {
              class: "sight-wire",
              d: place.wire,
              style: { "--len": 600, "--d": "0ms" },
            }),
          ],
        ),
      h(
        "form",
        {
          key: "form",
          role: "group",
          "aria-label": label,
          class: `sight-form${narrow ? " sight-sheet" : ""}${place.side === "right" ? " sight-form-right" : ""}`,
          style: narrow ? {} : { left: place.x, top: place.y },
          leave: narrow ? 0 : SIGHT_MENU_LEAVE_MS,
          onsubmit: this.submit,
          // On a phone the keyboard would cover the sheet before the type
          // is seen: the name is focused when tapped.
          mount: () => {
            if (!narrow) this.focus();
          },
        },
        [
          h("div", { class: "sight-form-fields" }, [
            modes &&
              modes.length > 1 &&
              h(
                "div",
                {
                  role: "group",
                  "aria-label": labels.modes,
                  class: "sight-modes",
                },
                modes.map((m) =>
                  h(
                    "button",
                    {
                      key: m.key,
                      type: "button",
                      "aria-pressed": m.key === this.mode,
                      onclick: () => {
                        this.mode = m.key;
                        this.redraw();
                        this.focus();
                      },
                    },
                    [m.label],
                  ),
                ),
              ),
            h("label", {}, [
              labels.name,
              h("input", {
                value: this.name,
                maxlength: 200,
                mount: (el) => {
                  this.input = el as HTMLInputElement;
                },
                oninput: (event: Event) => {
                  this.name = (event.target as HTMLInputElement).value;
                  this.redraw();
                },
              }),
            ]),
            drum &&
              typed &&
              h("label", {}, [
                labels.typeName,
                h("input", {
                  value: this.typeName,
                  placeholder: labels.typeNameHint,
                  oninput: (event: Event) => {
                    this.typeName = (event.target as HTMLInputElement).value;
                    this.redraw();
                  },
                }),
              ]),
            h("p", { class: "sight-preview", "aria-hidden": "true" }, [
              `${this.name.trim() || "…"}${suffix}${drum ? ` : ${type}` : ""}`,
            ]),
            h("button", { type: "submit", disabled: !this.name.trim() }, [
              labels.add,
            ]),
          ]),
          drum &&
            h(
              "div",
              {
                key: "drum",
                mount: (el) => {
                  this.drum = new Drum(el as HTMLElement, {
                    label: labels.type,
                    items,
                    index: this.index,
                    onChange: (index) => {
                      this.index = index;
                      this.redraw();
                    },
                  });
                  return () => {
                    this.drum = null;
                  };
                },
              },
              null,
            ),
        ],
      ),
    ];
  }
}
