import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Drum, Sheet } from "miralume/react";

const rates = ["10 Hz", "30 Hz", "60 Hz", "120 Hz", "1000 Hz"].map((label) => ({
  key: label,
  label,
  bad: label === "1000 Hz", // 選べるが、赤く示す
}));

export function SheetAndDrum() {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(1);
  // シートの要素が入る。外側のクリックの判定などに使える。
  const sheet = useRef<HTMLDivElement>(null);

  // Esc で閉じる処理は、使う側で書く。
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    // 照準の外では --sight（線の色）が決まっていないので、自分で決める。
    <div className="stage" style={{ "--sight": "var(--neon)" } as CSSProperties}>
      <Drum label="周期" items={rates} index={index} onChange={setIndex} />
      <div>
        <p>周期は {rates[index]!.label} です。</p>
        <button onClick={() => setOpen(true)}>シートで選ぶ</button>
      </div>
      {open && (
        <Sheet sheet={sheet} onClose={() => setOpen(false)}>
          <div className="sight-sheet" role="dialog" aria-label="周期を選ぶ">
            <div className="sight-sheet-title">周期を選ぶ</div>
            {rates.map((rate, i) => (
              <button
                key={rate.key}
                className="sight-sheet-item"
                autoFocus={i === index}
                onClick={() => {
                  setIndex(i);
                  setOpen(false);
                }}
              >
                {rate.label}
              </button>
            ))}
          </div>
        </Sheet>
      )}
    </div>
  );
}
