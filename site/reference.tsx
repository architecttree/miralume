import type {
  SightAction,
  SightForm,
  SightLabels,
  SightMenu,
  SightMenuItem,
  SightMode,
  SightOptions,
  SightPopup,
  SightToggle,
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
  left: ["SightButton | null", "左のボタン。なければ出ない"],
  right: ["SightButton | null", "右のボタン"],
  top: ["SightButton | null", "上のボタン。ポートの照準では出ない"],
  bottom: ["SightButton | null", "下のボタン。ポートの照準では出ない"],
  badge: [
    "{ text, label?, state? } | null",
    "弧の切れ目に出す短い文字。state は ok・warn・error。ポートの照準では出ない",
  ],
  gauge: [
    "{ value, label, state? } | null",
    "弧の外に描くゲージ。value は 0 から 1",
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
    "(open: SightSlot | null) => void",
    "メニュー、フォーム、小窓が開いたとき、閉じたとき",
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
  disabled: ["boolean", "押せない項目にする"],
  danger: ["boolean", "消すなどの操作として、赤く出す"],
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
  labels: ["SightFormLabels", "このフォームだけの文言。省くと Sight の labels.form"],
  onAdd: [
    "(name, type, typed, mode?) => void",
    "type は型の key で、「なし」は空文字、「その他」は null。そのとき typed に入力した型の名前が入る",
  ],
};

export const toggle: Rows<
  Omit<SightToggle, "kind" | "label" | "icon" | "data">
> = {
  pressed: ["boolean", "オンかどうか。自分では変わらないので、渡し直す"],
  onToggle: ["(pressed: boolean) => void", "押したとき。次の状態を受け取る"],
};

export const popup: Rows<
  Omit<SightPopup, "kind" | "label" | "icon" | "data">
> = {
  el: [
    "HTMLElement",
    "開く要素。図の箱の中に置いておく。場所は移さず、開いている間だけ見せる",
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
  form: ["SightFormLabels", "フォームの文言。フォームを置くとき"],
};

export const geometry: [string, string, string][] = [
  ["g.cx, g.cy", "number", "輪の中心"],
  ["g.r", "number", "輪の半径"],
  ["g.arc", "number", "外側の弧の半径。描き足すものはこれより外に置く"],
  ["open", "SightSlot | null", "メニュー、フォーム、小窓が開いている場所"],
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

export const slots: [string, string, string][] = [
  [
    "left, right, top, bottom",
    "miralume-button, -toggle, -menu, -form, -popup",
    "左、右、上、下のボタン。small の照準では左と右だけ",
  ],
  ["leader", "miralume-title", "引き出し線"],
  ["corner", "miralume-badge", "弧の切れ目"],
  ["ring", "miralume-gauge", "弧の外"],
];

const button: [string, string, string][] = [
  ["label", "文字", "ボタンの名前"],
  ["icon", "SVG のパス", "24 × 24。省くと、部品ごとの決まった形になる"],
];

export const tags: [tag: string, rows: [string, string, string][]][] = [
  [
    "miralume-sight",
    [
      ["for", "id", "囲む要素。外すと照準が消え、変えると滑るように移る"],
      ["label", "文字", "照準の読み上げ用の名前。省くと引き出し線の名前"],
      ["small", "", "付けると小さな輪になる（ポートなど）"],
      [
        "narrow",
        "true / false",
        "スマホ用の表示にするか。省くと、図の幅が 600px 未満のとき",
      ],
      ["avoid", "CSS セレクター", "ボタンと引き出し線が避ける要素"],
      ["covers", "CSS セレクター", "引き出し線だけが避ける要素"],
      ["target", "Element（JS のみ）", "id のない要素を囲むとき。for より優先"],
      ["decorate", "関数（JS のみ）", "「描き足す」の関数と同じ"],
      ["close()", "関数（JS のみ）", "開いているメニューやフォームを閉じる"],
    ],
  ],
  [
    "miralume-title",
    [
      ["name", "文字", "引き出し線に書く名前"],
      ["details", "文字", "付けると、線の先にこの名前のボタンが出る"],
      ["opens", "タブの name", "そのボタンで開くパネルのタブ"],
      ["（中身）", "文字", "名前の下に書く説明"],
    ],
  ],
  [
    "miralume-button",
    [
      ...button,
      ["value", "文字", "イベントで届く値"],
      ["opens", "タブの name", "押すと開くパネルのタブ"],
    ],
  ],
  [
    "miralume-toggle",
    [
      ...button,
      ["value", "文字", "イベントで届く値"],
      ["pressed", "", "オンのとき付く。押すと付いたり外れたりする"],
    ],
  ],
  [
    "miralume-popup",
    [
      ...button,
      ["（中身）", "HTML", "小窓の中身。スマホでは画面の下から出る"],
    ],
  ],
  [
    "miralume-menu",
    [
      ...button,
      ["heading", "文字", "メニューの名前。省くと label と同じ"],
      [
        "（中身）",
        "<button value>",
        "項目。data-count と data-count-label で件数、data-danger で赤、disabled で押せない項目、data-opens で開くタブ",
      ],
    ],
  ],
  [
    "miralume-form",
    [
      ...button,
      ["（中身）", "<option value>", "型。selected を付けたものから始まる"],
      [
        "（中身）",
        "<button value>",
        "追加するものの種類。data-suffix は確認の表示で名前の後に付く",
      ],
      ["other-label", "文字", "付けると、型の最後に、名前を入力する項目が出る"],
      [
        "name-label, type-label, none-label, type-name-label, type-name-hint, add-label, modes-label",
        "文字",
        "フォームの文言。省くと英語",
      ],
    ],
  ],
  [
    "miralume-badge",
    [
      ["（中身）", "文字", "短い文字か数"],
      ["label", "文字", "読み上げ用の説明"],
      ["state", "ok / warn / error", "色。省くと照準の色"],
    ],
  ],
  [
    "miralume-gauge",
    [
      ["value", "0 から 1", "割合"],
      ["label", "文字", "読み上げ用の名前"],
      ["state", "ok / warn / error", "色。省くと照準の色"],
    ],
  ],
  [
    "miralume-dock",
    [
      ["side", "left / right", "図のどちらの端に浮かべるか"],
      ["open", "タブの name", "開いているタブ。外すとタブの帯だけになる"],
      ["label", "文字", "読み上げ用の名前"],
      ["close-label", "文字", "閉じるボタンの名前。省くと英語"],
    ],
  ],
  [
    "miralume-tab",
    [
      ["name", "文字", "タブを区別する値"],
      ["label", "文字", "タブの名前"],
      ["count", "文字", "名前の後の件数"],
      ["（中身）", "HTML", "パネルの中身。閉じても残る"],
    ],
  ],
];

export const events: [string, string, string][] = [
  [
    "miralume-pick",
    "{ slot, value, pressed, target }",
    "ボタンかメニューの項目を押した。pressed は切り替えだけに入る。引き出し線のボタンでは value が details",
  ],
  [
    "miralume-add",
    "{ slot, name, type, typed, mode, target }",
    "フォームで追加した。型を入力したときは type が null で、typed に入る",
  ],
  [
    "miralume-open-change",
    "{ slot, open } か { tab, open }",
    "メニュー、フォーム、小窓、パネルのタブが開いた、閉じた",
  ],
  [
    "miralume-target",
    "{ target, previous }",
    "照準が別の要素に移った、出た、消えた。ないときは null",
  ],
];
