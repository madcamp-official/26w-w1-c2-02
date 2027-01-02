import type { CSSProperties } from "react";
import type { Bar, Stats } from "@/lib/stats";
import styles from "./Stats.module.css";

// 가장 긴 막대를 1로 본 길이
const size = (count: number, max: number) => ({ "--ratio": count / max }) as CSSProperties;

// 기간별 방문 수 세로 막대. 막대마다 횟수를 적고, 칸이 많은 일별 그래프는 날짜를 5일 간격으로만 적습니다.
export function TimelineBars({ bars }: { bars: Bar[] }) {
  const max = Math.max(...bars.map(({ count }) => count));
  const isDaily = bars.length > 12;
  return (
    <ol className={styles.timeline}>
      {bars.map(({ label, count }, index) => (
        <li key={label} aria-label={`${label} ${count}회`}>
          <span className={styles.column} aria-hidden="true">
            {count > 0 && (
              <>
                {count}
                <span className={styles.columnFill} style={size(count, max)} />
              </>
            )}
          </span>
          <span className={styles.tick} aria-hidden="true">
            {!isDaily ? label : index === 0 || (index + 1) % 5 === 0 ? index + 1 : ""}
          </span>
        </li>
      ))}
    </ol>
  );
}

// 음식 종류별 방문 수 가로 막대
export function KindBars({ bars }: { bars: Stats["kinds"] }) {
  const max = Math.max(...bars.map(({ count }) => count));
  return (
    <ul className={styles.kinds}>
      {bars.map(({ label, count, percent }) => (
        <li key={label}>
          <span>{label}</span>
          <span className={styles.track}>
            <span className={styles.trackFill} style={size(count, max)} />
          </span>
          <span className={styles.value}>
            {count}회 ({percent}%)
          </span>
        </li>
      ))}
    </ul>
  );
}
