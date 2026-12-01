---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: []
---

# Dashboard (index.html)

Scope: 메인 대시보드 한 화면. 모드 Operate. 스마트폰 우선, 데스크톱에서도 같은 화면을 가운데 정렬.
Audience/job: 학생 개발자가 값을 조절하며 실험하고, 시연 때 관객이 상태를 한눈에 읽는다.
Constraints: PRODUCT.md 참조. 1단계(UI + 시뮬레이션) 범위, BLE는 연결 골격까지.

## Direction contract

THESIS: 화면의 램프 세 개가 보드의 LED와 똑같이 켜진다. 대시보드 카드 더미 대신 신호등 하우징 하나가 상태를 말한다.
OWN-WORLD: 밝은 회색 바탕(#e9ecef), 무광 검정 하우징(#121417), 램프 초록 #2fd27a·노랑 #ffb81c·빨강 #ff4b3e, 꺼진 램프 #2a2e33. 흰 둥근 목록 판. Gothic A1 굵은 한글 + Barlow 표 숫자.
STORY: 들어오면 켜진 램프와 숫자로 상태를 안다. 무게를 넣고 적용하면 램프가 바뀐다. 모르는 값은 미확정으로 깜박인다.
FIRST VIEWPORT: 상단 브랜드와 모드 전환, 왼쪽 112px 세로 하우징에 램프 3개, 오른쪽 상태어(40px)와 위험도(76px), 수신 시각. 아래 흰 판에 적재 무게 입력, 속도, 기울기. 그 아래 60초 그래프. 하단 고정 주 버튼 "기기 연결".
SIGNATURE: 램프 전환은 페이드 없이 짧은 두 단계 점등. 미확정은 노랑 점멸, 강제 경보는 빨강 + 사유 줄.
FORM: IMPECCABLE'S PICK(그라운디드 1순위), seed:6b01fc3928ea7085
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
