import { useState } from "react";
import { useLeaveGhost } from "miralume/react";
import "./Leaving.css";

function Notice({ text, onClose }: { text: string; onClose: () => void }) {
  // 画面から外れたあとも 220 ms 残り、その間 class に leaving が付く。
  const leave = useLeaveGhost<HTMLLIElement>(220);
  return (
    <li ref={leave} className="notice">
      {text}
      <button onClick={onClose}>消す</button>
    </li>
  );
}

const first = ["Camera を接続しました", "Map を更新しました", "Arm が停止しました"];

export function Leaving() {
  const [notices, setNotices] = useState(first);
  return (
    <div className="stage">
      <ul className="notices">
        {notices.map((text) => (
          <Notice
            key={text}
            text={text}
            onClose={() => setNotices((all) => all.filter((t) => t !== text))}
          />
        ))}
      </ul>
      <button onClick={() => setNotices(first)}>元に戻す</button>
    </div>
  );
}
