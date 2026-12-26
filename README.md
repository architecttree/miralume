# miralume

図の上に重ねる、光る線の UI 部品です（React 用）。選んだ要素を囲む照準、照準から線でつながるメニュー、角を切った枠、開閉の動きと、その配色をまとめています。

名前は mira（照準）と lume（灯り）から付けました。ArchitectTree と juiz の画面で共通に使うために作っています。

A glowing look for screens over a diagram, for React: a sight round what is selected, menus wired to it, cut-corner frames and their motion.

**マニュアル**: https://architecttree.github.io/miralume/ （部品を動かしながら読めます）

> まだ 0.x なので、使い方が変わることがあります。

## 使い方

```sh
npm install miralume
```

依存は React 19 だけです。スタイルは、アプリ自身の CSS の後に読み込みます。

```tsx
import { Sight } from "miralume";
import "miralume/styles.css";

// 図と同じ大きさの、position を指定した箱の中に置く。
<div data-canvas="future" style={{ position: "relative", width: 1000, height: 800 }}>
  <Sight
    id="node-1"
    rect={{ x: 400, y: 300, w: 160, h: 80 }} // 囲む場所（画面上の座標）
    view={{ w: 1000, h: 800 }} // 図の大きさ
    title={{ name: "Camera", doc: "Takes pictures" }}
    right={{
      kind: "menu",
      label: "つなぐ",
      title: "つなぐ",
      icon: "M5 12h14", // 24 x 24 の SVG のパス
      items: [{ key: "push", label: "push" }],
      onPick: (key) => console.log(key),
    }}
    narrow={false} // スマホの幅なら true
    labels={{ sight: "選択中" }}
  />
</div>;
```

配色は、`<html data-theme="future">` ならページ全体に、`data-canvas="future"` ならその要素の中だけに付きます。

色を変えるときは、`:root` で次の変数を**すべて**決めます: `--bg`、`--surface`、`--text`、`--muted`、`--border`、`--accent`、`--accent-text`、`--danger`、`--neon`。スマホのシートは `<body>` の直下に出るので、`:root` に `--neon` があればページの色を、なければ未来風の色を使います。

| 部品 | 内容 |
| --- | --- |
| `Sight` | 照準。左右のボタンに操作・メニュー・フォームを割り当てる。名前と説明の引き出し線も描く |
| `Sheet`、`Drum` | スマホで下から出るシート、回して選ぶ型の一覧 |
| `HudFrame`、`HudSheet` | 角を切った枠 |
| `usePresence`、`useLeaveGhost`、`leaveGhost`、`motionAllowed` | 消えるときの動き |

設計の考え方は [docs/design.md](docs/design.md) にあります。

## 開発

Node 24 を使います。

```sh
npm ci
npm run check   # lint、型検査、テスト、ビルド
npm run site    # マニュアル（site/）を開く
```

マニュアルは、main に入ると GitHub Pages に出ます。部品のプロパティを足したら `site/reference.tsx` に説明を書きます（ないと型検査が失敗します）。

## ライセンス

次のどちらかを選んで利用できます。

- Apache License, Version 2.0（[LICENSE-APACHE](LICENSE-APACHE)）
- MIT License（[LICENSE-MIT](LICENSE-MIT)）

明示的に別の意思表示をしない限り、このリポジトリに提出されたコントリビューションは、Apache-2.0 ライセンスの定義に従い、追加の条件なしに上記と同じデュアルライセンスで提供されるものとします。
