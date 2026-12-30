# miralume

図の上に重ねる、光る線の UI 部品です。CSS と素の JavaScript だけで動きます。HTML のタグで書くことも、React の部品として使うこともできます。選んだ要素を囲む照準、照準から線でつながるメニュー、角を切った枠、開閉の動きと、その配色をまとめています。

名前は mira（照準）と lume（灯り）から付けました。ArchitectTree と juiz の画面で共通に使うために作っています。

A glowing look for screens over a diagram, in plain JavaScript and for React: a sight round what is selected, menus wired to it, cut-corner frames and their motion.

**マニュアル**: https://architecttree.github.io/miralume/ （部品を動かしながら読めます）

> まだ 0.x なので、使い方が変わることがあります。

## 使い方

```sh
npm install miralume
```

実行時の依存はありません。スタイルは、アプリ自身の CSS の後に読み込みます。

### HTML

照準の中身をタグで書き、操作をイベントで受け取ります。

```html
<!-- 図と同じ大きさの、position と data-canvas="future" を指定した箱。 -->
<div id="diagram" data-canvas="future">
  <div id="camera">Camera</div>

  <miralume-sight for="camera" label="選択中">
    <miralume-title slot="leader" name="Camera">写真を撮る</miralume-title>
    <miralume-menu slot="right" label="つなぐ" icon="M5 12h14">
      <button value="push">push</button>
      <button value="pull">pull</button>
    </miralume-menu>
  </miralume-sight>
</div>
```

```js
import "miralume/elements";
import "miralume/styles.css";

const diagram = document.querySelector("#diagram");
diagram.addEventListener("miralume-pick", (event) => {
  const { target, slot, value } = event.detail;
  console.log(target.id, slot, value); // camera right push
});
```

照準は `for` の要素を囲み、動いても追いかけます。

部品を置く場所（スロット）は 7 つです。

| スロット | 入る部品 |
| --- | --- |
| `left`、`right`、`top`、`bottom` | `miralume-button`、`miralume-toggle`、`miralume-menu`、`miralume-form`、`miralume-popup`（自由に HTML を書ける小窓） |
| `leader` | `miralume-title`（名前、説明、詳細ボタン） |
| `corner` | `miralume-badge`（短い文字か数） |
| `ring` | `miralume-gauge`（割合） |

`<miralume-dock side="right">` は、図の端に浮かぶ、タブの付いたパネルです。照準の部品に `opens="タブの名前"` を書くと、押したときに開きます。

ビルドをしないページで動く例は [examples/elements.html](examples/elements.html) に、タグと属性の一覧はマニュアルにあります。

### 素の JavaScript

```js
import { Sight } from "miralume";
import "miralume/styles.css";

// 図と同じ大きさの、position と data-canvas="future" を指定した箱。
const canvas = document.querySelector("#canvas");

const sight = new Sight(canvas, {
  id: "node-1",
  rect: { x: 400, y: 300, w: 160, h: 80 }, // 囲む場所（画面上の座標）
  view: { w: 1000, h: 800 }, // 図の大きさ
  title: { name: "Camera", doc: "Takes pictures" },
  right: {
    kind: "menu",
    label: "つなぐ",
    title: "つなぐ",
    icon: "M5 12h14", // 24 x 24 の SVG のパス
    items: [{ key: "push", label: "push" }],
    onPick: (key) => console.log(key),
  },
  narrow: false, // スマホの幅なら true
  labels: { sight: "選択中" },
});

sight.update({ rect: { x: 380, y: 300, w: 160, h: 80 } }); // 変わったものだけ渡す
sight.destroy(); // 消える動きをしてから、いなくなる
```

どの部品も `new 部品(要素, 設定)`、`update(変えるもの)`、`destroy()` の形です（`Drum` には片付けるものがないので `destroy` はなく、要素ごと外します）。

ビルドをしないページでは、1 つのファイルを読み込むと `miralume.Sight` のように使えます。動く例は [examples/plain.html](examples/plain.html) にあります。

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/miralume@0.4/styles.css" />
<script src="https://cdn.jsdelivr.net/npm/miralume@0.4/dist/miralume.min.js"></script>
```

### React

React 19 で使えます。`miralume/react` から読み込みます。

```tsx
import { Sight } from "miralume/react";
import "miralume/styles.css";

<div data-canvas="future" style={{ position: "relative", width: 1000, height: 800 }}>
  <Sight
    id="node-1"
    rect={{ x: 400, y: 300, w: 160, h: 80 }}
    view={{ w: 1000, h: 800 }}
    title={{ name: "Camera", doc: "Takes pictures" }}
    narrow={false}
    labels={{ sight: "選択中" }}
  />
</div>;
```

0.1.0 から移るときは、読み込み元の `"miralume"` を `"miralume/react"` に変えます。部品の名前と props は同じです。

### 配色

配色は、`<html data-theme="future">` ならページ全体に、`data-canvas="future"` ならその要素の中だけに付きます。

色を変えるときは、`:root` で次の変数を**すべて**決めます: `--bg`、`--surface`、`--text`、`--muted`、`--border`、`--accent`、`--accent-text`、`--danger`、`--neon`。スマホのシートは `<body>` の直下に出るので、`:root` に `--neon` があればページの色を、なければ未来風の色を使います。

### 部品

| 部品 | 内容 | 素の JS | React |
| --- | --- | --- | --- |
| `Sight` | 照準。上下左右のボタンに操作・切り替え・メニュー・フォーム・小窓を割り当てる。引き出し線、バッジ、ゲージも描く | ○ | ○ |
| `Sheet`、`Drum` | スマホで下から出るシート、回して選ぶ型の一覧 | ○ | ○ |
| `HudFrame` | 角を切った枠 | ○ | ○ |
| `HudSheet` | 枠の付いた、下から出るシートの中身 | `Sheet` に含む | ○ |
| `leaveGhost`、`motionAllowed` | 消えるときの動き | ○ | ○ |
| `usePresence`、`useLeaveGhost` | 同じものの React のフック | | ○ |

輪のまわりに描き足すには、素の JS では `decorate: (svg, g, open) => …`、React では子に渡す関数を使います。

設計の考え方は [docs/design.md](docs/design.md) にあります。

## 開発

Node 24 を使います。

```sh
npm ci
npm run check   # lint、型検査、テスト、ビルド
npm run site    # マニュアル（site/）を開く
```

マニュアルは、main に入ると GitHub Pages に出ます。部品のプロパティを足したら `site/reference.tsx` に説明を書きます（ないと型検査が失敗します）。

### 公開

1. `package.json` と `package-lock.json` の版を上げて、main に入れます（`npm version 0.3.0 --no-git-tag-version` で両方が変わります）。
2. GitHub の [Publish](https://github.com/architecttree/miralume/actions/workflows/publish.yml) で「Run workflow」を押します。検査とテストに通ると、npm に承認待ちとして送られます。
3. [npmjs.com](https://www.npmjs.com/) の「Staged Packages」タブで中身を確かめ、「Approve」を押して 2 段階認証をすると、公開されます。

スマホのブラウザからもできます。一度出した版は、同じ番号では出し直せません。

## ライセンス

次のどちらかを選んで利用できます。

- Apache License, Version 2.0（[LICENSE-APACHE](LICENSE-APACHE)）
- MIT License（[LICENSE-MIT](LICENSE-MIT)）

明示的に別の意思表示をしない限り、このリポジトリに提出されたコントリビューションは、Apache-2.0 ライセンスの定義に従い、追加の条件なしに上記と同じデュアルライセンスで提供されるものとします。
