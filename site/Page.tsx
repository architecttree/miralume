import { Code } from "./Code.tsx";
import { Hero } from "./Hero.tsx";
import { Palette } from "./Palette.tsx";
import { Plain } from "./Plain.tsx";
import plainHtml from "./demos/plain.html?raw";
import plainCode from "./demos/plain.js?raw";
import { start as startPlain } from "./demos/plain.js";
import elementsHtml from "./demos/elements.html?raw";
import elementsCode from "./demos/elements.js?raw";
import { start as startElements } from "./demos/elements.js";
import slotsHtml from "./demos/slots.html?raw";
import slotsCode from "./demos/slots.js?raw";
import { start as startSlots } from "./demos/slots.js";
import * as ref from "./reference.tsx";
import { Buttons } from "./demos/Buttons.tsx";
import buttonsCode from "./demos/Buttons.tsx?raw";
import { Decoration } from "./demos/Decoration.tsx";
import decorationCode from "./demos/Decoration.tsx?raw";
import { Details } from "./demos/Details.tsx";
import detailsCode from "./demos/Details.tsx?raw";
import detailsCss from "./demos/Details.css?raw";
import { FirstSight } from "./demos/FirstSight.tsx";
import firstSightCode from "./demos/FirstSight.tsx?raw";
import { Flow } from "./demos/Flow.tsx";
import flowCode from "./demos/Flow.tsx?raw";
import { Leaving } from "./demos/Leaving.tsx";
import leavingCode from "./demos/Leaving.tsx?raw";
import leavingCss from "./demos/Leaving.css?raw";
import { Port } from "./demos/Port.tsx";
import portCode from "./demos/Port.tsx?raw";
import { SheetAndDrum } from "./demos/SheetAndDrum.tsx";
import sheetAndDrumCode from "./demos/SheetAndDrum.tsx?raw";
import useSizeCode from "./demos/useSize.ts?raw";

const REPOSITORY = "https://github.com/architecttree/miralume";

const SECTIONS = [
  ["start", "はじめる"],
  ["html", "HTML で書く"],
  ["plain", "素の JavaScript で使う"],
  ["first", "React で使う"],
  ["buttons", "ボタン"],
  ["details", "引き出し線と詳細パネル"],
  ["draw", "描き足す"],
  ["port", "ポートを囲む"],
  ["flow", "React Flow と使う"],
  ["sheet", "シートとドラム"],
  ["motion", "消えるときの動き"],
  ["colors", "色を変える"],
  ["props", "Sight のプロパティ"],
  ["notes", "知っておくこと"],
] as const;

function Section({
  id,
  children,
}: {
  id: (typeof SECTIONS)[number][0];
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{SECTIONS.find(([s]) => s === id)![1]}</h2>
      {children}
    </section>
  );
}

type Row = [name: string, type: string, about: string];

function Table({
  of,
  first = "名前",
  second = "型",
}: {
  of: Record<string, [string, string]> | Row[];
  first?: string;
  second?: string;
}) {
  const rows = Array.isArray(of)
    ? of
    : Object.entries(of).map(([name, [type, about]]): Row => [
        name,
        type,
        about,
      ]);
  return (
    <table>
      <thead>
        <tr>
          <th scope="col">{first}</th>
          <th scope="col">{second}</th>
          <th scope="col">内容</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, type, about]) => (
          <tr key={name + type}>
            <th scope="row">
              <code>{name}</code>
            </th>
            <td>
              <code>{type}</code>
            </td>
            <td>{about}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Page() {
  return (
    <>
      <header className="top">
        <a className="wordmark" href="#top">
          miralume
        </a>
        <span>
          <a href="https://www.npmjs.com/package/miralume">npm</a>
          <a href={REPOSITORY}>GitHub</a>
        </span>
      </header>
      <div className="intro" id="top">
        <h1>図の上に、照準を重ねる</h1>
        <p>
          miralume は、図の上に重ねる光る線の UI
          部品です。HTML でも、素の JavaScript でも、React でも使えます。選んだ要素を囲む照準と、そこから線でつながるメニューやフォーム、枠、開閉の動きが入っています。下の図で要素を選んで、左右のボタンを押してみてください。
        </p>
      </div>
      <Hero />
      <div className="body">
        <nav aria-label="目次">
          {SECTIONS.map(([id, title]) => (
            <a key={id} href={`#${id}`}>
              {title}
            </a>
          ))}
        </nav>
        <main>
          <Section id="start">
            <p>
              ほかのライブラリは要りません。React 用の部品は React 19
              で使えます。まだ 0.x なので、使い方が変わることがあります。
            </p>
            <Code name="ターミナル">npm install miralume</Code>
            <p>
              スタイルは、アプリ自身の CSS の<strong>後</strong>
              に読み込みます。
            </p>
            <Code name="main.js">
              {'import "./app.css";\nimport "miralume/styles.css";'}
            </Code>
            <p>配色を付ける範囲を選びます。</p>
            <Code name="index.html">
              {
                '<!-- ページ全体 -->\n<html data-theme="future">\n\n<!-- 図の中だけ -->\n<div data-canvas="future">…</div>'
              }
            </Code>
          </Section>

          <Section id="html">
            <p>
              照準の中身を HTML
              のタグで書き、操作をイベントで受け取れます。<code>for</code>{" "}
              に図の要素の <code>id</code>{" "}
              を書くと、照準がその要素を囲み、動いても追いかけます。図の要素は、HTML
              か SVG の要素にします。
            </p>
            <Plain markup={elementsHtml} start={startElements} />
            <Code name="elements.html">{elementsHtml}</Code>
            <Code name="elements.js">{elementsCode}</Code>
            <p>
              <code>&lt;miralume-sight&gt;</code> は、図と同じ大きさで{" "}
              <code>position</code>{" "}
              を指定した箱の中の、拡大やスクロールをする部分の外に置きます。ビルドをしないページでは、下の「素の
              JavaScript で使う」にある 1
              つのファイルを読み込むだけで、タグも使えます。
            </p>
            <h3>スロットと部品</h3>
            <p>
              部品をどこに置くかは <code>slot</code> で決めます。1
              つのスロットに入る部品は 1 つです。
            </p>
            <Table of={ref.slots} first="スロット" second="入る部品" />
            <h3>小窓、左右のパネル、バッジ、ゲージ</h3>
            <p>
              下のボタンは、自由に HTML
              を書ける小窓を開きます。引き出し線のボタンと、メニューの「イシューを見る」は、右のパネルのタブを開きます。別の要素を選ぶと、
              <code>miralume-target</code>{" "}
              を受けてパネルの中身を書き換えます。要素を選んだだけでは、パネルは開きません。
            </p>
            <Plain markup={slotsHtml} start={startSlots} tall />
            <Code name="slots.html">{slotsHtml}</Code>
            <Code name="slots.js">{slotsCode}</Code>
            <p>
              パネルは、図の箱の中ならどこに書いてもかまいません。照準のないページでも使えます。
            </p>
            <h3>属性</h3>
            <p>
              部品に付けた <code>data-*</code>{" "}
              の属性は、描かれるボタンにも付きます。属性や中身を後から書き換えると、照準も変わります。
            </p>
            {ref.tags.map(([tag, rows]) => (
              <div key={tag}>
                <h4>
                  <code>{`<${tag}>`}</code>
                </h4>
                <Table of={rows} second="値" />
              </div>
            ))}
            <h3>イベント</h3>
            <p>
              部品から出て親へ伝わるので、図の箱でまとめて受けられます。
              <code>target</code> は、照準が囲んでいる要素です。
            </p>
            <Table of={ref.events} first="イベント" second="detail" />
          </Section>

          <Section id="plain">
            <p>
              どの部品も、<code>new 部品(要素, 設定)</code>{" "}
              で作り、<code>update(変えるもの)</code>{" "}
              で変え、<code>destroy()</code> で外します。
            </p>
            <Plain markup={plainHtml} start={startPlain} />
            <Code name="plain.html">{plainHtml}</Code>
            <Code name="plain.js">{plainCode}</Code>
            <p>
              ビルドをしないページでは、1 つのファイルを読み込むと{" "}
              <code>miralume.Sight</code> のように使えます。
            </p>
            <Code name="index.html">
              {
                '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/miralume@0.4/styles.css" />\n<script src="https://cdn.jsdelivr.net/npm/miralume@0.4/dist/miralume.min.js"></script>'
              }
            </Code>
            <h3>部品の作り方</h3>
            <Table of={ref.parts} first="作り方" second="使える関数" />
            <h3>素の JavaScript の Sight だけの設定</h3>
            <p>
              ほかの設定は、下の「Sight
              のプロパティ」と同じです。<code>narrow</code> は省けます。
            </p>
            <Table of={ref.plainSight} />
          </Section>

          <Section id="first">
            <p>
              React の部品は <code>miralume/react</code>{" "}
              から読み込みます。ここから先の見本は React
              で書いています。渡す値は素の JavaScript でも同じです。
            </p>
            <p>
              <code>Sight</code> は、図と同じ大きさで <code>position</code>{" "}
              を指定した箱の中に置きます。渡すのは、囲む場所（
              <code>rect</code>）と図の大きさ（<code>view</code>
              ）です。図を拡大しても照準の大きさは変わりません。
            </p>
            <FirstSight />
            <Code name="FirstSight.tsx">{firstSightCode}</Code>
            <p>
              図の大きさは、次のようなフックで測れます。ここから先の見本はこれを使っています。
            </p>
            <Code name="useSize.ts">{useSizeCode}</Code>
            <p className="aside">
              見本の <code>canvas</code> や <code>node</code> などの class
              は、このページの CSS です。miralume には入っていません。
            </p>
          </Section>

          <Section id="buttons">
            <p>
              照準の左右と上下に 1 つずつボタンを置けます。<code>kind</code>{" "}
              で、すぐ実行する <code>action</code>、オンとオフを切り替える{" "}
              <code>toggle</code>、項目を選ぶ <code>menu</code>
              、名前と型を入力する <code>form</code>、自分の要素を開く{" "}
              <code>popup</code>{" "}
              から選びます。メニューは、出す側に場所がなければ別の側に出ます。
            </p>
            <Buttons />
            <Code name="Buttons.tsx">{buttonsCode}</Code>
            <h3>どのボタンにも共通のプロパティと onClick</h3>
            <p>
              <code>onClick</code> は <code>action</code> だけのものです。
            </p>
            <Table of={ref.action} />
            <h3>menu</h3>
            <Table of={ref.menu} />
            <h3>menu の項目（SightMenuItem）</h3>
            <Table of={ref.item} />
            <h3>form</h3>
            <Table of={ref.form} />
            <h3>form の切り替え（SightMode）</h3>
            <Table of={ref.mode} />
            <h3>toggle</h3>
            <Table of={ref.toggle} />
            <h3>popup</h3>
            <Table of={ref.popup} />
          </Section>

          <Section id="details">
            <p>
              <code>title</code>{" "}
              を渡すと、名前と説明が引き出し線に沿って書かれます。
              <code>onOpenDetails</code>{" "}
              も渡すと、線の先に詳細を開くボタンが付きます。パネルには{" "}
              <code>HudFrame</code> で角を切った枠を付けられます。
            </p>
            <Details />
            <Code name="Details.tsx">{detailsCode}</Code>
            <Code name="Details.css">{detailsCss}</Code>
            <h3>HudFrame</h3>
            <Table of={ref.frame} />
            <p>
              <code>HudSheet</code> は、<code>bottom</code>{" "}
              の枠と背景を中身に付ける箱です。<code>Sheet</code>{" "}
              が中で使っています。
            </p>
          </Section>

          <Section id="draw">
            <p>
              <code>Sight</code>{" "}
              の子に関数を渡すと、輪のまわりに SVG を描き足せます（素の JavaScript では{" "}
              <code>decorate</code>）。拡大して輪が図に入りきらないときは、描き足したものも消えます。
            </p>
            <Decoration />
            <Code name="Decoration.tsx">{decorationCode}</Code>
            <h3>関数が受け取る値</h3>
            <Table of={ref.geometry} />
          </Section>

          <Section id="port">
            <p>
              <code>port</code>{" "}
              を渡すと、要素の一部を小さな輪で囲みます。両端の四角と本体を押し比べてみてください。
            </p>
            <Port />
            <Code name="Port.tsx">{portCode}</Code>
          </Section>

          <Section id="flow">
            <p>
              miralume は図のライブラリに依存しません。React Flow（
              <code>@xyflow/react</code>
              ）と使うときは、節点の場所を画面上の四角形に直す部品を 1
              つ書きます。節点を動かしても、図を動かしても、照準が付いていきます。
            </p>
            <Flow />
            <Code name="Flow.tsx">{flowCode}</Code>
          </Section>

          <Section id="sheet">
            <p>
              <code>Sheet</code>{" "}
              は画面の下から出るシート、<code>Drum</code>{" "}
              は回して選ぶ一覧です。照準のメニューとフォームが使っている部品で、単独でも使えます。
              <code>Drum</code>{" "}
              は、ホイール、スワイプ、上下の矢印キーで回ります。照準の外に置くときは、線の色{" "}
              <code>--sight</code> も決めてください。
            </p>
            <SheetAndDrum />
            <Code name="SheetAndDrum.tsx">{sheetAndDrumCode}</Code>
            <h3>Sheet</h3>
            <Table of={ref.sheet} />
            <h3>Drum</h3>
            <Table of={ref.drum} />
          </Section>

          <Section id="motion">
            <p>
              要素を外すと、その場で消えてしまい、閉じる動きを付けられません。
              <code>useLeaveGhost</code>{" "}
              は、外れた要素を少しの間だけ残します。素の JavaScript では、要素を外す直前に{" "}
              <code>leaveGhost</code> を呼びます。残っている間は、押すことも読み上げもできません。
            </p>
            <Leaving />
            <Code name="Leaving.tsx">{leavingCode}</Code>
            <Code name="Leaving.css">{leavingCss}</Code>
            <h3>動きの関数</h3>
            <Table of={ref.motion} first="関数" />
          </Section>

          <Section id="colors">
            <p>
              色は 9 つの変数で決まります。選ぶと、このページ全体の色が変わります。変えるときは、
              <code>:root</code> で<strong>9 つすべて</strong>
              を決めてください。
            </p>
            <Palette />
            <p>
              自分の色を使うなら、<code>data-theme="future"</code> も{" "}
              <code>data-canvas="future"</code>{" "}
              も付けません。付けると、その範囲は基本の色になります。シートは{" "}
              <code>&lt;body&gt;</code> の直下に出るので、
              <code>:root</code> に <code>--neon</code>{" "}
              があればページの色を、なければ基本の色を使います。
            </p>
          </Section>

          <Section id="props">
            <p>
              <code>id</code>、<code>rect</code>、<code>view</code>、
              <code>narrow</code>、<code>labels</code>{" "}
              は必ず渡します。ほかは省けます。
            </p>
            <Table of={ref.sight} />
            <h3>labels</h3>
            <Table of={ref.labels} />
          </Section>

          <Section id="notes">
            <h3>キーボード</h3>
            <p>
              メニューを開くと最初の項目に移り、上下の矢印キーで選べます。Esc
              か外側のクリックで閉じます。<code>Sheet</code>{" "}
              を単独で使うときは、Esc の処理を自分で書きます。
            </p>
            <h3>フォームの見た目</h3>
            <p>
              フォームの入力欄と追加ボタンには、色や枠を付けていません。アプリの{" "}
              <code>input</code> と <code>button</code>{" "}
              のスタイルがそのまま付きます。
            </p>
            <h3>図の余白のクリック</h3>
            <p>
              照準のボタンのクリックは、親の要素にも伝わります。図の余白のクリックで選択を外すなら、「React で使う」の見本のように照準の外側で止めます。
            </p>
            <h3>動きを減らす設定</h3>
            <p>
              OS
              で動きを減らす設定になっていると、開閉や引き出し線の動きを省き、すぐに表示します。
            </p>
            <h3>サーバーでの描画</h3>
            <p>
              部品はページに載ってから描くので、サーバーが返す HTML
              には照準の中身が出ません。<code>Sheet</code>{" "}
              はブラウザでだけ描いてください。
            </p>
            <h3>ライセンス</h3>
            <p>
              Apache License 2.0 と MIT License
              のどちらかを選んで使えます。不具合や要望は{" "}
              <a href={`${REPOSITORY}/issues`}>GitHub の Issues</a>{" "}
              へお寄せください。
            </p>
          </Section>
        </main>
      </div>
    </>
  );
}
