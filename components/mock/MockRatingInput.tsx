import { useState } from "react";
import type { Rating } from "@/lib/mock/types";
export default function MockRatingInput({
  rating: r
}: {
  rating: Rating;
}) {
  const [score, set] = useState(r.score);
  return <div className="rating">
 <div className="row"><strong>{r.criterionName}</strong>{score === null ? "미평가" : score.toFixed(1) + "점"}</div>
 <input type="hidden" name={"score" + r.criterionId} value={score ?? ""} />
 <div className="stars">{[1, 2, 3, 4, 5].map(n => <span key={n}><svg viewBox="0 0 24 24" aria-hidden="true">
 <path d="M12 2l3 6.5 7 1-5 5 1.3 7-6.3-3.4-6.3 3.4 1.3-7-5-5 7-1z" fill="#fff" stroke="#985537" />
 <path fill="#b84925" d="M12 2l3 6.5 7 1-5 5 1.3 7-6.3-3.4-6.3 3.4 1.3-7-5-5 7-1z" style={{
            clipPath: "inset(0 " + (100 - Math.min(1, Math.max(0, (score ?? 0) - n + 1)) * 100) + "% 0 0)"
          }} />
 </svg>
 {[n - .5, n].map(v => <button type="button" key={v} aria-label={r.criterionName + " " + v + "점"} aria-pressed={score === v} onClick={() => set(v)} />)}</span>)}
 <button type="button" className="plain" onClick={() => set(null)}>해제</button></div></div>;
}
