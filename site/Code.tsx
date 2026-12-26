import { Fragment, useState } from "react";

const TOKEN =
  /(\/\*[\s\S]*?\*\/|(?<!:)\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*"|`[^`]*`)|\b(import|from|export|function|return|const|if|type|null|true|false)\b/g;

/** Comments, strings and keywords, told apart. */
function colored(code: string) {
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const m of code.matchAll(TOKEN)) {
    out.push(code.slice(at, m.index));
    const kind = m[1] ? "c" : m[2] ? "s" : "k";
    out.push(<span className={`tok-${kind}`}>{m[0]}</span>);
    at = m.index + m[0].length;
  }
  out.push(code.slice(at));
  return out.map((part, i) => <Fragment key={i}>{part}</Fragment>);
}

export function Code({ name, children }: { name?: string; children: string }) {
  const code = children.trim();
  const [copied, setCopied] = useState<"" | "done" | "failed">("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied("done");
    } catch {
      setCopied("failed");
    }
    window.setTimeout(() => setCopied(""), 1600);
  };
  return (
    <figure className="code">
      <figcaption>
        <span>{name}</span>
        <button onClick={copy} aria-live="polite">
          {copied === "done"
            ? "コピーしました"
            : copied === "failed"
              ? "コピーできません"
              : "コピー"}
        </button>
      </figcaption>
      <pre tabIndex={0}>
        <code>{colored(code)}</code>
      </pre>
    </figure>
  );
}
