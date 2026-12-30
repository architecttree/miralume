# miralume の設計

## 目的

ArchitectTree と juiz の管理画面で、使用感をそろえ、同じ部品を使い回して熟成させる。見た目は ArchitectTree を正とし、juiz を寄せる。

## 決めたこと

- **本体は何にも依存しない**: 部品は CSS と素の JavaScript で書き、React 用（`src/react/`）はそれを包むだけにする。React を使わない人やプロジェクトも使えるように、0.2.0 で分けた。図のライブラリ（React Flow など）、翻訳、状態管理も使わない。ESLint の `no-restricted-imports` で守る。
- **入口は `miralume` が素の JS、`miralume/react` が React**: React の部品の名前と props は 0.1.0 と同じに保つ。`react` と `react-dom` は、なくてもよい peerDependencies にする。
- **HTML のタグは、`Sight` の上の薄い層にする**（`miralume/elements`、0.3.0）: `<miralume-sight>` は中の部品を読んで `Sight` に渡し、操作を親へ伝わるイベントにするだけで、自分では描かない。`miralume` だけを読み込む人にタグを登録しないように、入口を分ける。`<script>` 用のファイルには両方を入れる。
- **照準の枠を「スロット」と呼ぶ**: 部品は `slot` 属性で場所を選び、1 つのスロットに 1 つ入る。ボタンの `left`・`right`・`top`・`bottom`、引き出し線の `leader`、弧の切れ目の `corner`、弧の外の `ring` の 7 つ。輪が一番小さいときにスマホの 44px のボタンを離して置けるのは 4 つまでで、それより多い操作はメニューに入れる。ポートの照準は輪が小さいので、ボタンは左右だけ。Shadow DOM は使わない。使うと、アプリが `.sight-ring` などに当てている CSS が効かなくなるため。
- **タグの照準は、囲む要素の場所を毎フレーム調べる**: 要素が動いたことを知らせる仕組みがブラウザにないため。変わったときだけ描き直し、囲む要素がなければ調べない。Canvas に描く図は対象にしない。
- **アプリの HTML は動かさない**: 小窓（`miralume-popup`）とパネル（`miralume-dock`）の中身は、書かれた場所のまま、位置と表示だけを変える。別の場所へ移すと、React などが描いた中身を見失うため。スマホの小窓は、ブラウザの popover で一番上に出す。
- **パネルは自動では開かない**: 図を広く使うため（ArchitectTree の #920）。照準が移ると `miralume-target` が出るので、開きたいアプリはそれを受けて開く。
- **描き直しても要素を作り直さない**: 作り直すと、出るときの動きがもう一度始まり、フォーカスと入力中の文字も失われる。`src/dom.ts` の `Root` が、前との違いだけをページに反映する。自分が描いたもの以外には触れない。
- **`<script>` 用に 1 ファイルも作る**: `dist/miralume.min.js`（`miralume` というグローバル変数）。中身は `src/script.ts`。
- **場所は画面上の四角形で受け取る**: 節点の座標を四角形に直すのは、アプリ側の薄い包みの仕事にする。
- **文言は受け取る**: `labels` などで渡す。`data-tour` のような属性は、ボタンや項目の `data` で渡す。
- **CSS は 1 つのファイル**: どちらの入口でも同じ `styles.css` をアプリの CSS の後に読む。
- **色は変数で決め、名前を変えない**: アプリは `:root` で同じ変数を決めて、別の見た目を作れる（juiz の `data-theme="classic"`）。`.sight-ring` などのクラス名も、アプリの CSS が使うので保つ。
- **シートの色はページに合わせる**: シートは `<body>` の直下に出て、図の `data-canvas` の色を引き継げない。`:root` に `--neon` があればその色を引き継ぎ、なければ（明るいページに未来風の図だけを置くとき）基本の色を自分で持つ。`data-theme` の有無で見分けないのは、ArchitectTree の明るいテーマにも `data-theme` があるため。
- **ファイル名は大文字・小文字だけの違いにしない**: `dist/` に `sight.js` と `Sight.js` が並ぶと、macOS と Windows で片方が消えるため。
- **ライセンスは juiz と同じ `MIT OR Apache-2.0`**: juiz が画面を同梱して配るときに、条件がそろうため。
- **`dist/` は git に入れない**: `prepare` で作る。
- **npm には GitHub Actions から、人がボタンを押し、npm で承認して公開する**（`.github/workflows/publish.yml`）: npm のトークンは置かず、npm の Trusted Publisher（OIDC）で認証する。npm はワークフローをファイル名で見分けるので、名前を変えたら npm の設定も作り直す。ワークフローは `npm stage publish` で承認待ちにするだけで、npmjs.com でメンテナーが 2 段階認証をして承認すると公開される。出した版は取り消しにくく、リポジトリに書き込めるだけの人が公開できないようにするため。

## 中身

| 部品 | ファイル |
| --- | --- |
| `Sight` | `src/Sight.ts`、フォームは `SightForm.ts`、位置の計算は `geometry.ts` |
| HTML のタグ | `src/elements.ts`（照準）、`src/dock.ts`（パネル）、共通のもの `src/element.ts` |
| 小窓 | `src/popup.ts` |
| 引き出し線 | `src/SightLeader.ts`、`leader.ts` |
| `Sheet`、`Drum`、`HudFrame` | 同名のファイル |
| 消えるときの動き | `src/motion.ts` |
| 要素の描画 | `src/dom.ts` |
| React の部品とフック | `src/react/`（`usePart.ts` が本体の部品を React につなぐ） |
| 配色と見た目 | `styles.css` |

React の `Sight` の子に関数を渡すと（素の JS では `decorate`）、輪の中心（`cx`・`cy`）と半径（`r`）、外側の弧の半径（`arc`）、開いているメニューかフォームの側（スロットの名前か `null`）を受け取って SVG を重ねられる。

React の `Sight` は `display: contents` の `<div>` を 1 つ置き、その中を本体に任せる。React の `Sheet` だけは中身が React のものなので、要素も React が作り、計算だけを本体と共有する。部品はページに載ってから描くので、サーバーでの描画（SSR）の HTML には中身が出ない。

引き出し線は、右上、左上、折り返し（左へ、右へ）、右下、左下の順に試し、図に収まって `avoid` と `covers` に重ならない最初の場所に出す。折り返しは、スマホの真ん中に大きな要素があるときのように左右に幅が残らないときの形で、輪の上から 60° で上がり、弧の上を反対の向きへ引く。どこにも収まらなければ出さない。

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
