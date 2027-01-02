import Link from "next/link";
import styles from "./MockIntro.module.css";

// The four quadrants of food-sheet.png, in carousel order.
const dishes = ["0% 0%", "100% 0%", "0% 100%", "100% 100%"];

function FoodCarousel() {
  return (
    <div className={styles.carousel} aria-hidden="true">
      <div className={styles.track}>
        {/* Extra tiles on both sides keep the wrap outside the viewport. */}
        {Array.from({ length: 11 }, (_, index) => {
          const position = index - 4;
          const dish = index % dishes.length;
          return (
            <div
              key={position}
              className={styles.slot}
              style={{ left: position * 100 + "%" }}
            >
              <div
                className={styles.photo}
                style={{
                  backgroundPosition: dishes[dish],
                  animationDelay: `calc(var(--start) - ${(4 - dish) % 4} * var(--step))`,
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Intro() {
  return (
    <section className={`entry ${styles.intro}`}>
      <div className={styles.content}>
        <div className={styles.heading}>
          <div className={styles.logo}>또갈지도</div>
          <h1>맛있었던 그곳,<br />다시 찾고 싶을 때?</h1>
        </div>
        <FoodCarousel />
        <div className={styles.paper}>
          <div className={styles.binding} aria-hidden="true">
            {Array.from({ length: 11 }, (_, index) => <span key={index} />)}
          </div>
          <div className={styles.copy}>
            나만의 기준으로 맛집을 메모하고,<br />
            방문 통계로 내 취향을 발견해요.
            <b>오늘 다시 갈 곳까지 추천받아 보세요.</b>
          </div>
        </div>
      </div>
      <div className={styles.actions}>
        <Link href="/mock/signup">회원가입</Link>
        <Link href="/mock/login">로그인</Link>
      </div>
    </section>
  );
}
