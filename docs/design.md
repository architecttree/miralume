# miralume の設計

## 目的

ArchitectTree と juiz の管理画面で、使用感をそろえ、同じ部品を使い回して熟成させる。見た目は ArchitectTree を正とし、juiz を寄せる。

## 決めたこと

- **依存は React だけ**: 図のライブラリ（React Flow など）、翻訳、状態管理は使わない。使う側で版が違っても影響を受けないため。ESLint の `no-restricted-imports` で守る。
- **場所は画面上の四角形で受け取る**: 節点の座標を四角形に直すのは、アプリ側の薄い包みの仕事にする。
- **文言は受け取る**: `labels` などで渡す。`data-tour` のような属性は、ボタンや項目の `data` で渡す。
- **CSS は 1 つのファイル**: `styles.css` をアプリの CSS の後に読む。
- **色は変数で決め、名前を変えない**: アプリは `:root` で同じ変数を決めて、別の見た目を作れる（juiz の `data-theme="classic"`）。`.sight-ring` などのクラス名も、アプリの CSS が使うので保つ。
- **シートの色はページに合わせる**: シートは `<body>` の直下に出て、図の `data-canvas` の色を引き継げない。`:root` に `--neon` があればその色を引き継ぎ、なければ（明るいページに未来風の図だけを置くとき）基本の色を自分で持つ。`data-theme` の有無で見分けないのは、ArchitectTree の明るいテーマにも `data-theme` があるため。
- **ファイル名は大文字・小文字だけの違いにしない**: `dist/` に `sight.js` と `Sight.js` が並ぶと、macOS と Windows で片方が消えるため。
- **ライセンスは juiz と同じ `MIT OR Apache-2.0`**: juiz が画面を同梱して配るときに、条件がそろうため。
- **`dist/` は git に入れない**: `prepare` で作る。

## 中身

| 部品 | ファイル |
| --- | --- |
| `Sight` | `src/Sight.tsx`、フォームは `SightForm.tsx`、位置の計算は `geometry.ts` |
| 引き出し線 | `src/SightLeader.tsx`、`leader.ts` |
| `Sheet`、`Drum` | 同名のファイル |
| `HudFrame`、`HudSheet` | `src/HudFrame.tsx` |
| `usePresence`、`useLeaveGhost` など | `src/motion.ts` |
| 配色と見た目 | `styles.css` |

`Sight` の子に関数を渡すと、輪の中心（`cx`・`cy`）と半径（`r`）、外側の弧の半径（`arc`）、開いているメニューかフォームの側（`"left"`・`"right"`・`null`）を受け取って SVG を重ねられる。

## マニュアル

`site/` に置き、GitHub Pages に出す（`.github/workflows/pages.yml`）。npm の版には入れない。

- **見本のコードは、動いているコードそのもの**: `site/demos/` のファイルを、動かすのと同じものから文字として読み込んで表示する。説明と動きがずれないため。
- **miralume 自身で作る**: 公開した版ではなく `src/` を使う。このため、まだ公開していない変更も載る。
- **プロパティの表は型で守る**: `site/reference.tsx` は部品の型の全項目を求める。

## 進め方

1. ArchitectTree の中で切り離す（済み）。
2. このリポジトリに移す。
3. juiz で試す。
4. リポジトリと npm に公開する（最初の版は 0.1.0）。
5. ArchitectTree と juiz を、公開した版に切り替える。
6. 浮かぶパネル、「+」の扇、コマンドメニュー、接続線を足す。
