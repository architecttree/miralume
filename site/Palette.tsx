import { useEffect, useState } from "react";
import { Code } from "./Code.tsx";

const NAMES = [
  "--bg",
  "--surface",
  "--text",
  "--muted",
  "--border",
  "--accent",
  "--accent-text",
  "--danger",
  "--neon",
] as const;
type Colors = Record<(typeof NAMES)[number], string>;

const colors = (...values: string[]) =>
  Object.fromEntries(NAMES.map((name, i) => [name, values[i]])) as Colors;

const PRESETS: { label: string; light?: true; colors: Colors }[] = [
  {
    label: "基本",
    colors: colors(
      "#05070f",
      "#0a1020",
      "#c9f6ff",
      "#7aa6b8",
      "#1c3a52",
      "#22e4ff",
      "#021018",
      "#ff4f8b",
      "#22e4ff",
    ),
  },
  {
    label: "夕焼け",
    colors: colors(
      "#140a12",
      "#22101d",
      "#ffe9dc",
      "#c49a92",
      "#4a2436",
      "#ff8a5c",
      "#1d0a05",
      "#ff5c7a",
      "#ff8a5c",
    ),
  },
  {
    label: "若草",
    colors: colors(
      "#07110c",
      "#0d1c14",
      "#e0f7e6",
      "#86ab93",
      "#1f4430",
      "#6be58f",
      "#04150a",
      "#ff6b6b",
      "#6be58f",
    ),
  },
  {
    label: "明るい",
    light: true,
    colors: colors(
      "#f4f8fb",
      "#ffffff",
      "#10222e",
      "#4d6675",
      "#c3d3dd",
      "#00709e",
      "#ffffff",
      "#c2185b",
      "#00709e",
    ),
  },
];

/** What each variable colors. */
const USES: Record<(typeof NAMES)[number], string> = {
  "--bg": "図の背景。ドラムと端子の中",
  "--surface": "ボタン、メニュー、フォーム、シートの面",
  "--text": "文字",
  "--muted": "補足の文字、件数",
  "--border": "シートの項目の区切り",
  "--accent": "部品を使うアプリ側の強調（部品の線は --neon）",
  "--accent-text": "強調色の上の文字",
  "--danger": "選べるが合わない候補（ドラムの bad）",
  "--neon": "照準、線、枠の色と光",
};

/** Black or white-ish, whichever reads on `hex`. */
function textOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? "#021018" : "#ffffff";
}

export function Palette() {
  const [preset, setPreset] = useState(0);
  const [now, setNow] = useState(PRESETS[0]!.colors);
  const light = PRESETS[preset]!.light;

  // On the page itself, as an app would set them.
  useEffect(() => {
    const { style } = document.documentElement;
    for (const name of NAMES) style.setProperty(name, now[name]);
    style.colorScheme = light ? "light" : "dark";
  }, [now, light]);

  const css = `:root {\n  color-scheme: ${light ? "light" : "dark"};\n${NAMES.map((n) => `  ${n}: ${now[n]};`).join("\n")}\n}`;
  return (
    <>
      <div className="switches">
        {PRESETS.map((p, i) => (
          <button
            key={p.label}
            aria-pressed={i === preset}
            onClick={() => {
              setPreset(i);
              setNow(p.colors);
            }}
          >
            {p.label}
          </button>
        ))}
        <label>
          光の色
          <input
            type="color"
            value={now["--neon"]}
            onChange={(event) => {
              const neon = event.target.value;
              setNow((c) => ({
                ...c,
                "--neon": neon,
                "--accent": neon,
                "--accent-text": textOn(neon),
              }));
            }}
          />
        </label>
      </div>
      <div className="swatches">
        {NAMES.map((name) => (
          <div key={name}>
            <i style={{ background: `var(${name})` }} />
            <code>{name}</code>
            <span>{USES[name]}</span>
          </div>
        ))}
      </div>
      <Code name="アプリの CSS">{css}</Code>
    </>
  );
}
