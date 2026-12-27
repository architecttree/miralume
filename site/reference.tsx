import type {
  SightAction,
  SightForm,
  SightLabels,
  SightMenu,
  SightMenuItem,
  SightMode,
  SightOptions,
} from "miralume";
import type { SightProps } from "miralume/react";

/** A property's type and what it does. Every property of the library's
 * types must be here, or the type check fails. */
type Rows<T> = { [K in keyof Required<T>]: [type: string, about: string] };

export const sight: Rows<SightProps> = {
  id: [
    "string",
    "囲んでいる要素の ID。変わると、照準は前の場所から滑るように移る",
  ],
  rect: ["Box", "囲む場所 { x, y, w, h }。図の左上を原点にした画面上の座標"],
  view: ["{ w, h }", "図の画面上の大きさ"],
  narrow: [
    "boolean",
    "スマホの幅なら true。ボタンが 44px になり、メニューとフォームは下からのシートになる",
  ],
  labels: ["SightLabels", "読み上げなどに使う文言"],
  left: [
    "SightAction | SightMenu | SightForm | null",
    "左のボタン。なければ出ない",
  ],
  right: [
    "SightAction | SightMenu | null",
    "右のボタン。フォームは置けない",
  ],
  title: [
    "{ name, doc? } | null",
    "引き出し線に書く名前と説明。メニューを開いている間とポートの照準では出ない",
  ],
  onOpenDetails: [
    "() => void",
    "渡すと、引き出し線の先に詳細を開くボタンが付く。labels.details も必要",
  ],
  port: ["string | null", "要素の一部（ポートなど）の ID。輪が小さくなる"],
  avoid: ["Box[]", "図の上に浮かぶボタンなど。照準のボタンと引き出し線が避ける"],
  covers: ["Box[]", "図の上に重なるパネルなど。引き出し線だけが避ける"],
  children: [
    "(g, open) => ReactNode",
    "輪のまわりに SVG を描き足す関数",
  ],
};

/** What only the sight without React takes. */
export const plainSight: Rows<Omit<SightOptions, keyof SightProps>> = {
  decorate: [
    "(svg, g, open) => void",
    "輪のまわりに描き足す。照準を描くたびに呼ばれ、前に svg に入れたものは残っている",
  ],
  onOpenChange: [
    '(open: "left" | "right" | null) => void',
    "メニューかフォームが開いたとき、閉じたとき",
  ],
};

export const parts: [string, string, string][] = [
  [
    "new Sight(canvas, options)",
    "update, close, destroy",
    "canvas は、図と同じ大きさで position を指定した箱",
  ],
  ["new Drum(el, options)", "update", "el は空の要素。外すときは要素ごと外す"],
  [
    "new HudFrame(panel, options)",
    "update, destroy",
    "panel は枠を付ける要素。position を指定しておく",
  ],
  [
    "new Sheet(content, options)",
    "destroy",
    "作ると開き、destroy で閉じる。content は中に入れる要素",
  ],
];

export const action: Rows<Omit<SightAction, "kind">> = {
  label: ["string", "ボタンの名前"],
  icon: ["string", "24 × 24 の SVG のパス。線で描かれる"],
  data: ["DataAttributes", "ボタンに付ける data-* 属性（テストや案内に使う）"],
  onClick: ["() => void", "押したとき"],
};

export const menu: Rows<
  Omit<SightMenu, "kind" | "label" | "icon" | "data">
> = {
  title: ["string", "メニューの名前"],
  items: ["SightMenuItem[]", "項目"],
  onPick: ["(key: string) => void", "選んだ項目の key を受け取る"],
};

export const item: Rows<SightMenuItem> = {
  key: ["string", "項目を区別する値"],
  label: ["string", "表示する名前"],
  count: ["number", "名前の後の件数"],
  countLabel: ["string", "件数の説明。シートでは件数の代わりに出る"],
  data: ["DataAttributes", "項目に付ける data-* 属性"],
};

export const form: Rows<
  Omit<SightForm, "kind" | "label" | "icon" | "data">
> = {
  types: ["{ key, label }[]", "ドラムに並ぶ型。先頭に「なし」が付く"],
  initial: ["string", "最初に選ばれている型の key"],
  other: [
    "boolean",
    "最後に「その他」を足す。types が空でこれも false なら、名前だけのフォームになる",
  ],
  modes: ["SightMode[]", "追加するものの切り替え。2 つ以上で表示される"],
  onAdd: [
    "(name, type, typed, mode?) => void",
    "type は型の key で、「なし」は空文字、「その他」は null。そのとき typed に入力した型の名前が入る",
  ],
};

export const mode: Rows<SightMode> = {
  key: ["string", "onAdd の mode に渡る値"],
  label: ["string", "表示する名前"],
  suffix: ["string", "プレビューで名前の後に付ける文字"],
};

export const labels: Rows<SightLabels> = {
  sight: ["string", "照準全体の名前"],
  details: ["string", "詳細を開くボタンの名前。onOpenDetails を渡すとき"],
  form: ["SightFormLabels", "フォームの文言。left にフォームを置くとき"],
};

export const geometry: [string, string, string][] = [
  ["g.cx, g.cy", "number", "輪の中心"],
  ["g.r", "number", "輪の半径"],
  ["g.arc", "number", "外側の弧の半径。描き足すものはこれより外に置く"],
  ["open", '"left" | "right" | null', "メニューかフォームが開いている側"],
];

export const drum: [string, string, string][] = [
  ["label", "string", "一覧の名前"],
  ["items", "{ key, label, bad? }[]", "候補。bad は赤く示す"],
  ["index", "number", "選ばれている候補の番号"],
  ["onChange", "(index: number) => void", "回して選んだとき"],
];

export const sheet: [string, string, string][] = [
  ["sheet", "RefObject<HTMLDivElement | null>", "シートの要素が入る ref"],
  ["onClose", "() => void", "シートの外側を押したとき"],
  ["clear", "boolean", "true なら後ろを暗くしない"],
  ["children", "ReactNode", "中身"],
];

export const frame: [string, string, string][] = [
  [
    "side",
    '"left" | "right" | "bottom"',
    "太く光る辺の側。画面の端に付ける側を選ぶ",
  ],
  ["open", "boolean", "左右の枠で、見出しの下の線を引くか"],
];

export const motion: [string, string, string][] = [
  [
    "usePresence(open, ms)",
    '"open" | "closing" | "closed"',
    "閉じたあと ms の間だけ closing を返す",
  ],
  [
    "useLeaveGhost(ms, when?)",
    "ref",
    "要素が画面から外れたあと ms の間だけ、leaving の class を付けて残す",
  ],
  [
    "leaveGhost(node, ms)",
    "void",
    "同じことを、フックを使わずに行う。要素が外れる直前に呼ぶ",
  ],
  [
    "motionAllowed()",
    "boolean",
    "動かしてよいか。OS の「視差効果を減らす」などの設定に従う",
  ],
];
