# 26w-w1-c2-02

## 공통과제 I : 웹 기반 프로젝트 (2인 1팀)

**목적:** 공통 과제를 함께 수행하며 웹 개발의 전체 흐름을 빠르게 익히고 협업에 적응하기

**결과물:** 기획부터 배포까지 완료된 웹 서비스와 관련 문서 일체

---

## 팀원

| 이름 | 학교 | GitHub | 역할 |
|---|---|---|---|
| 이건호 | KAIST | khlee3227 |  |
| 김민지 | UNIST | unichondria |  |
| 성민혁 | 고려대학교 | riscentvader |  |

---

## 기획안

- **주제:** 개인 맞춤형 맛집 기록 및 추천 웹 서비스

- **목적:** 지도 앱(현재 카카오맵 한정)에서 장소 정보를 가져와 자신만의 맛집 데이터베이스를 구축하고, 개인적인 평가를 기반으로 상황과 취향에 맞는 장소를 추후 재발견할 수 있도록 한다.

- **핵심 기능:**
  - 장소 등록: 카카오맵의 공유하기로 복사한 링크를 붙여넣어 가게 이름, 주소, URL 가져오기 (앱 설치 없이 휴대폰 브라우저에서 사용) / 안드로이드는 PWA로 설치하면 카카오맵 공유 메뉴에서 바로 저장
  - 맞춤형 평가: 맛, 가성비, 분위기, 위생 등 사용자가 직접 평가 기준 설정 / 방문 기록별 글자 수 제한 없는 비공개 메모
  - 순위 및 통계(option): 평가 데이터를 기반으로 기준별 정렬 및 순위 산정
  - 지도 시각화(option): 지도 위에 방문 장소를 점으로 표시, 순위에 따라 색상과 번호 구분
  - 맞춤형 추천(option): 과거 사용자 데이터를 기반으로 음식 종류, 거리, 예산, 방문 목적 등 주요 변수에 가중치를 부여하는 추천 알고리즘을 적용해 맞춤형 장소를 제공

/// 임의로 추가
**기존 서비스와의 차별점**
- 고정된 별점 및 항목 체크 방식이 아닌 사용자 정의 평가 항목
- 개인적인 상황별 순위/통계 제공
- 대중의 리뷰나 인기 순위가 아닌 자신의 방문 경험과 취향을 기반으로 장소 추천
- 방문 기록의 시계열 관리(기존 기록을 덮어쓰지 않음)
///

- **예상 사용자:**
  - 공개 리뷰 작성은 부담스럽지만 개인적인 감상을 남기고 싶은 사람
  - 만족했던 음식점을 다시 방문하고 싶지만 이름이나 위치를 잊어버리는 사람
  - 자신만의 기준으로 맛집을 체계적으로 기록하고 관리하고 싶은 사람
  - 새로운 맛집 탐색보다 기존에 방문했던 장소를 상황에 맞게 재방문하고 싶은 사람

- **팀원별 역할:**

| 팀원 | 담당 분야 | 주요 업무 |
|---|---|---|
| 김민지 | 프론트엔드 및 UI/UX | 화면 설계, UI 구현, 메모·평가·추천 화면 개발 |
| 이건호 | 백엔드 및 DB | 로그인, DB 설계, 카카오맵 링크 연동, 데이터 저장 및 API 개발 |
| 성민혁 | 데이터 분석 및 시각화 | 좌표 변환, 지도 시각화, 순위·통계 산정, 가중치 기반 추천 알고리즘 구현 |


### 개발 일정

| 날짜 | 목표 |
|---|---|
| Day 1 | 서비스 기획 확정 및 팀원별 역할 분담 |
| Day 2 | 기능 명세, 화면·DB 설계 및 개발 환경 구축 |
| Day 3 | 기본 UI, 로그인, 카카오맵 링크 연동 및 장소 정보 저장 기능 구현 |
| Day 4 | 개인 메모, 사용자 정의 평가 기준 및 방문별 후기 기록 구현 |
| Day 5 | 지도 시각화, 통계·순위 및 가중치 기반 추천 기능 구현 |
| Day 6 | 전체 기능 통합, 모바일·PC 테스트, 오류 수정 및 배포 |
| Day 7 | 최종 점검, 문서 정리 및 발표 준비 |
---

## 기능 명세서

| 기능 | 설명 | 우선순위 |
|---|---|---|
|  |  | 필수 |
|  |  | 필수 |
|  |  | 선택 |
|  |  | 선택 |

---

## IA 및 화면 설계서

### 서비스 구조 (IA)

<!-- Figma 링크 또는 이미지 첨부 -->

### 페이지별 화면 설계

| 페이지 | 주요 UI 요소 | 사용자 행동 | 비고 |
|---|---|---|---|
| 메인 |  |  |  |
|  |  |  |  |
|  |  |  |  |

---

## DB 스키마

<!-- ERD 이미지 또는 테이블 정의 -->

### 테이블 목록

| 테이블명 | 설명 |
|---|---|
|  |  |
|  |  |

### 주요 테이블 스키마

```sql
-- 예시
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  ...
);
```

---

## API 문서

| Method | Endpoint | 설명 | 요청 | 응답 | 인증 |
|---|---|---|---|---|---|
| GET |  |  |  |  |  |
| POST |  |  |  |  |  |
| PUT |  |  |  |  |  |
| DELETE |  |  |  |  |  |

---

## 배포 결과물

- **서비스 URL:**
- **시연 영상:** (선택)

### 실행 방법

Node.js 22.18 이상과 Docker Desktop이 필요합니다.

```bash
# 의존성 설치
npm install

# 로컬 DB 실행 (처음에는 이미지를 내려받느라 오래 걸립니다)
npm run db:start

# 환경 설정: db:start가 출력한 Publishable 키와 Secret 키를 .env.local에 넣습니다
cp .env.example .env.local

# 식당 목록 넣기 (예시 데이터)
npm run import:restaurants -- scripts/sample-restaurants.csv

# 실행 후 http://localhost:3000 접속
npm run dev
```

- **실제 식당 데이터:** 받은 CSV를 열 이름과 값 그대로 `restaurants`, `kakao_links` 테이블에 넣습니다. 두 파일은 저장소에 없으므로 팀원에게 받아 실행합니다.
  - `npm run import:restaurants -- restaurants.csv`
  - `npm run import:links -- kakao_links.csv`
- **검사:** `npm test`(링크·주소 처리), `npm run typecheck`(타입)
- **카카오 로그인:** Supabase 대시보드에서 Kakao 로그인을 켜고 "Allow users without an email"을 허용해야 합니다. 그 전에는 이메일로 가입해 쓸 수 있습니다.
- **안드로이드 공유 메뉴:** HTTPS로 배포한 주소를 안드로이드 Chrome에서 열어 설치해야 카카오맵 공유 메뉴에 나타납니다.
- **배포할 때:** Supabase의 Redirect URLs에 `https://배포주소/**`를 추가합니다.

### 기술 스택

| 분류 | 사용 기술 |
|---|---|
| Frontend |  |
| Backend |  |
| Database |  |
| Deployment |  |
| 기타 |  |

---

## 회고 문서

> [KPT 방법론 참고](https://velog.io/@habwa/%EB%8B%A8%EA%B8%B0-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%ED%9A%8C%EA%B3%A0-KPT-%EB%B0%A9%EB%B2%95%EB%A1%A0)

### Keep — 잘 된 점, 다음에도 유지할 것

-
-
-

### Problem — 아쉬웠던 점, 개선이 필요한 것

-
-
-

### Try — 다음번에 시도해볼 것

-
-
-

### 팀원별 소감

**팀원 1:**

> 

**팀원 2:**

> 

**팀원 3:**

> 

---

## 참고 자료

- [SDD(스펙 주도 개발) 이해하기](https://news.hada.io/topic?id=21338)
- [Software Design Document Best Practices](https://www.atlassian.com/work-management/project-management/design-document)
- [IA 정보구조도 작성 방법](https://brunch.co.kr/@nyonyo/7)
- [기획자 화면설계서 작성법](https://brunch.co.kr/@soup/10)
- [Figma 와이어프레임 가이드](https://www.figma.com/ko-kr/resource-library/what-is-wireframing/)
- [무료 Figma 와이어프레임 키트](https://www.figma.com/ko-kr/templates/wireframe-kits/)
- [와이어프레임 실전](https://www.elancer.co.kr/blog/view?seq=164)
- [ERD/DB 설계 총정리](https://inpa.tistory.com/entry/DB-%F0%9F%93%9A-%EB%8D%B0%EC%9D%B4%ED%84%B0-%EB%AA%A8%EB%8D%B8%EB%A7%81-%EA%B0%9C%EB%85%90-ERD-%EB%8B%A4%EC%9D%B4%EC%96%B4%EA%B7%B8%EB%9E%A8)
- [API 명세서 작성 가이드라인](https://velog.io/@sebinChu/BackEnd-API-%EB%AA%85%EC%84%B8%EC%84%9C-%EC%9E%91%EC%84%B1-%EA%B0%80%EC%9D%B4%EB%93%9C-%EB%9D%BC%EC%9D%B8)
- [좋은 README 작성하는 방법](https://velog.io/@sabo/good-readme)
- [단기 프로젝트 회고 KPT 방법론](https://velog.io/@habwa/%EB%8B%A8%EA%B8%B0-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%ED%9A%8C%EA%B3%A0-KPT-%EB%B0%A9%EB%B2%95%EB%A1%A0)
