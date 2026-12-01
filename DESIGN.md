---
name: Cargo Safety
description: 보드의 LED와 똑같이 켜지는 신호등 하나로 적재물 위험 상태를 말하는 스마트폰 대시보드
colors:
  ground: "#e9ecef"
  panel: "#ffffff"
  housing: "#121417"
  ink: "#121417"
  mute: "#545b63"
  hair: "#e3e6ea"
  field: "#cfd4d9"
  lamp-off: "#2a2e33"
  green: "#2fd27a"
  yellow: "#ffb81c"
  red: "#ff4b3e"
  green-ink: "#13734a"
  yellow-ink: "#8a5a00"
  red-ink: "#b3261e"
  focus: "#1b64da"
typography:
  display:
    fontFamily: "Gothic A1, system-ui, -apple-system, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "clamp(28px, 9.5vw, 40px)"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  score:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "76px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  value:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 600
    fontFeature: "tnum"
  title:
    fontFamily: "Gothic A1, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 800
    letterSpacing: "-0.01em"
  label:
    fontFamily: "Gothic A1, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 700
  body:
    fontFamily: "Gothic A1, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
  caption:
    fontFamily: "Gothic A1, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
rounded:
  control: "10px"
  button: "16px"
  panel: "18px"
  housing: "28px"
  pill: "999px"
  lamp: "50%"
spacing:
  gutter: "16px"
  stack: "14px"
  panel-x: "18px"
  row-y: "13px"
components:
  button-primary:
    backgroundColor: "{colors.housing}"
    textColor: "{colors.panel}"
    typography: "{typography.title}"
    rounded: "{rounded.button}"
    height: "56px"
    width: "100%"
  button-primary-hover:
    backgroundColor: "{colors.lamp-off}"
  button-apply:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.panel}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "44px"
  button-apply-hover:
    backgroundColor: "{colors.lamp-off}"
  chip:
    backgroundColor: "#eef0f2"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "36px"
  input-number:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "44px"
    width: "96px"
  panel:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.panel}"
    padding: "4px 18px"
  housing:
    backgroundColor: "{colors.housing}"
    rounded: "{rounded.housing}"
    padding: "16px"
    width: "112px"
  lamp:
    backgroundColor: "{colors.lamp-off}"
    rounded: "{rounded.lamp}"
    size: "80px"
---

# Design System: Cargo Safety

## Overview

**Creative North Star: "The Traffic Light"**

화면은 보드의 실물 LED를 그대로 옮긴 신호등이다. 대시보드 카드 더미 대신 무광 검정 하우징 하나가 상태를 말하고, 램프 세 개는 위에서부터 빨강, 노랑, 초록 순서로 걸린다. 켜진 램프는 칠한 색이 아니라 내는 빛이다. 중심이 뜨겁고 가장자리로 갈수록 어두워지며, 하우징 위로 부드러운 빛이 번진다. 램프마다 짧은 차양 테가 위를 덮는다.

밝은 회색 바탕 위에 흰 둥근 판이 쌓이고, 판 안은 가는 선으로 나뉜 목록이다. 한글은 Gothic A1의 굵은 획으로, 숫자는 Barlow 표 숫자로 쓴다. 화면 폭과 상관없이 가운데 한 줄 기둥에 담기고, 주 동작은 하단에 고정된다.

상태는 색만으로 전달하지 않는다. 램프 옆에는 항상 상태어가 붙고, 상태어는 바탕 위에서 읽히는 별도의 진한 잉크로 칠한다. 모르는 값은 정상처럼 보이지 않게 노랑 점멸로 표시한다.

**Key Characteristics:**
- 무광 검정 하우징 하나에 램프 세 개, 위에서부터 빨강·노랑·초록.
- 켜진 램프는 방사형 발광(뜨거운 중심 + 번지는 빛), 꺼진 램프는 어두운 원판.
- 램프 색과 글자 색은 분리된 두 벌이다.
- Gothic A1 굵은 한글과 Barlow 표 숫자.
- 최대 480px 가운데 단일 기둥, 하단 고정 도크.
- 페이드 없는 단계형 점등과 점멸.

## Colors

밝고 차가운 회색 무대 위에서 검정 하우징과 세 가지 신호색만 강하게 울린다.

### Primary
- **Matte Housing Black** (housing): 신호등 하우징과 하단 주 버튼의 바탕이다. 같은 값이 본문 잉크(ink)로도 쓰인다.

### Signal (lamp colors)
- **Go Green** (green): 정상일 때 켜지는 램프 빛이다.
- **Amber Yellow** (yellow): 주의, 미확정 점멸, 텍스트 선택 배경, 그래프의 40점 기준선에 쓴다.
- **Stop Red** (red): 위험일 때 켜지는 램프 빛이고, 그래프의 70점 기준선에 쓴다.
- **Dark Lamp** (lamp-off): 꺼진 램프의 원판이다. 주 버튼과 적용 버튼의 hover 바탕으로도 쓴다.

### State Inks
- **Green Ink** (green-ink): 상태어 "정상"의 글자색이다.
- **Yellow Ink** (yellow-ink): 상태어 "주의"의 글자색이다.
- **Red Ink** (red-ink): 상태어 "위험", 강제 경보 사유 줄, 입력 오류 문구와 오류 테두리, 도크 연결 오류 문구에 쓴다.

### Neutral
- **Cool Ground** (ground): 페이지 바탕이자 브라우저 theme-color다.
- **Panel White** (panel): 목록 판, 입력칸, 선택된 모드 세그먼트의 바탕이다.
- **Ink** (ink): 본문 글자, 그래프 선, 슬라이더 accent다.
- **Mute** (mute): 보조 설명, 단위, 수신 시각, 그래프 머리글이다.
- **Hairline** (hair): 목록 행 사이 1px 구분선이다.
- **Field Stroke** (field): 입력칸과 선택 상자의 1.5px 테두리다.
- **Focus Blue** (focus): 키보드 초점 3px 외곽선 전용이다.

### Named Rules
**The Two Sets Rule.** 램프 색(green, yellow, red)은 빛으로만 쓰고, 밝은 바탕 위 글자에는 반드시 상태 잉크(green-ink, yellow-ink, red-ink)를 쓴다.

**The Signal Only Rule.** 세 신호색은 램프, 그래프 기준선, 상태어처럼 상태를 말하는 자리에만 쓴다. 장식, 버튼, 강조에 쓰지 않는다. 예외는 텍스트 선택 배경(yellow) 하나다.

## Typography

**Display Font:** Gothic A1 (with system-ui, Apple SD Gothic Neo, Malgun Gothic)
**Body Font:** Gothic A1
**Label/Mono Font:** Barlow, tabular figures (숫자 전용)

**Character:** 굵은 고딕 한글이 상태를 단호하게 말하고, 좁고 단단한 Barlow 표 숫자가 값이 바뀌어도 자리를 지킨다.

### Hierarchy
- **Display** (800, clamp(28px, 9.5vw, 40px), 1.1, -0.03em): 상태어 한 줄. 정상/주의/위험/미확정/기울기 단독/경보 꺼짐/센서 오류/연결 대기. 단어 단위 줄바꿈(keep-all).
- **Score** (Barlow 600, 76px, 1, -0.03em): 위험도 숫자. 뒤의 "/100"은 Barlow 500 20px mute.
- **Value** (Barlow 600, 26px): 속도와 기울기 값. 입력칸 숫자는 같은 서체 22px.
- **Title** (800, 17px): 브랜드 이름과 하단 주 버튼.
- **Label** (700, 14–15px): 목록 행 이름, 슬라이더 이름, 설정 요약, 버튼과 모드 세그먼트(13–14px).
- **Body** (500, 13px): 수신 시각, 오류 문구(700), 도크 메시지(700).
- **Caption** (500, 12px): 행 아래 보조 설명, 그래프 머리글, 시연용 고지.

### Named Rules
**The Tabular Figures Rule.** 바뀌는 숫자는 모두 Barlow 표 숫자(tabular-nums)로 쓴다. 한글 서체로 숫자를 쓰지 않는다.

**The Subset Rebuild Rule.** 글꼴은 index.html과 src/*.js에 쓰인 글자만 담은 자체 호스팅 부분집합(Gothic A1 500/700/800, Barlow 500/600)이다. UI 문구를 바꾸면 fonts/build_subset.py로 부분집합을 다시 만든다. 다시 만들지 않으면 새 글자가 대체 서체로 깨져 보인다.

## Layout

화면은 모든 폭에서 최대 480px의 가운데 단일 기둥이다. 데스크톱에서도 넓히지 않고 같은 화면을 가운데에 둔다. 좌우 여백은 16px, 구획 사이 간격은 14px이다.

첫 구획은 신호 영역이다. 왼쪽 112px 열에 세로 하우징, 오른쪽에 상태어·위험도·수신 시각·강제 경보 사유가 22px 간격으로 놓인다. 359px 이하에서는 하우징 열이 88px, 간격이 16px, 램프가 64px로 줄어든다.

그 아래 흰 판이 차례로 쌓인다: 적재 무게·속도·기울기 목록, 최근 60초 그래프(72px 높이), 시뮬레이션 조절, 접히는 설정. 판 안 목록 행은 위아래 13px(조밀 행 12px), 행 사이는 1px 구분선이다.

주 버튼은 화면 하단에 고정된 도크에 있다. 도크는 바탕색이 아래에서 위로 사라지는 그라데이션이고, 내용 폭은 448px, 아래에 기기 safe-area를 더한다. 본문은 도크에 가리지 않도록 아래에 96px + safe-area 여백을 둔다. 상단 바도 위쪽 safe-area를 더한다.

## Elevation & Depth

평평한 판 위주의 시스템이다. 흰 판은 그림자 없이 바탕과의 명도 차이로만 떠 보인다. 깊이는 신호 영역에만 집중된다: 하우징은 바탕 위에 놓인 물체이고, 켜진 램프는 빛을 낸다.

### Shadow Vocabulary
- **Housing drop** (`box-shadow: 0 10px 24px rgba(18, 20, 23, .22)`): 하우징 전용. 물체가 바탕 위에 놓인 무게감.
- **Lamp spill** (`box-shadow: 0 0 22px 2px color-mix(in srgb, var(--c) 45%, transparent)`): 켜진 램프의 빛 번짐. 램프 색에서 파생된다.
- **Segment lift** (`box-shadow: 0 1px 3px rgba(18, 20, 23, .12)`): 선택된 모드 세그먼트의 흰 알약.

### Named Rules
**The Emitted Light Rule.** 켜진 램프는 단색 채움이 아니라 방사형 발광이다. 중심은 램프 색과 흰색 35% 혼합, 42% 지점에서 램프 색, 가장자리는 검정 쪽으로 72% 혼합이며, 바깥으로 빛이 번진다.

**The Flat Panel Rule.** 정보 판에는 그림자를 주지 않는다. 그림자는 하우징, 램프 빛, 선택된 세그먼트에만 쓴다.

## Shapes

모서리는 모두 둥글고, 물체가 클수록 반경이 크다. 램프는 완전한 원, 하우징 28px(좁은 화면 22px), 목록 판 18px, 주 버튼 16px, 입력칸·적용 버튼·칩·선택 상자 10px, 모드 세그먼트는 알약형이다. 램프 위 차양은 램프보다 양옆 5px 넓은 6px 두께의 윗호(#22262b)로, 위쪽만 덮는다. 설정 펼침 표시는 2px 선으로 그린 꺾쇠다.

## Components

### Signal (signature)
신호등 하우징과 그 옆의 판독값이다.
- **Housing:** housing 바탕, 28px 모서리, 16px 안쪽 여백, 램프 사이 14px.
- **Lamp:** 80px 원. 꺼짐은 lamp-off 원판에 아래쪽이 살짝 밝은 방사형 음영(#33383e). 켜짐은 Emitted Light Rule을 따른다. 각 램프에 차양 테가 있다.
- **Lamp mapping:** 정상은 초록, 주의는 노랑, 위험은 빨강이다. 미확정과 센서 오류는 노랑 점멸이다. 기울기 단독은 기울기가 위험이면 빨강, 그 밖에는 노랑 점멸이다. 경보 꺼짐과 연결 대기는 세 램프가 모두 꺼진다.
- **Ignition:** 램프가 바뀔 때마다 140ms 동안 두 단계로 점등한다(밝기 45%, 75%, 이어서 전체). steps(1)로 끊어서 바뀌고 페이드하지 않는다.
- **Blink:** 노랑 램프가 1초 주기 steps(1)로 켜지고 꺼진다. 동작 줄이기 설정에서는 점등과 점멸을 끄고, 꺼진 원판 안쪽에 6px 노랑 고리를 그린다.
- **Readout:** 상태어는 Display, 정상·주의·위험일 때만 상태 잉크로 칠한다. 위험도는 Score. 미확정·기울기 단독·경보 꺼짐·센서 오류·연결 대기일 때 위험도 숫자는 흐린 회색으로 물러난다. 강제 경보는 "강제 경보 · 사유" 한 줄을 red-ink 800 14px로 붙인다.

### Buttons
- **Primary:** 도크의 전폭 버튼. 56px 높이, 16px 모서리, housing 바탕에 흰 글자 800 17px. hover 가능한 기기에서 lamp-off로 밝아진다. 처리 중에는 55% 불투명도.
- **Apply:** 입력칸 옆 44px 높이, 10px 모서리, ink 바탕 흰 글자 700 14px. hover는 lamp-off.
- **Chip:** 행 안의 보조 동작(GPS 켜기, CSV 내보내기). 36px 높이, #eef0f2 바탕, ink 글자 700 13px. hover는 #e2e5e8.
- **Focus:** 모든 조작 요소는 focus 색 3px 외곽선, 2px 간격.

### Mode Segment
상단 오른쪽 알약형 라디오 묶음(시뮬레이션/기기). #dde1e5 트랙에 3px 안쪽 여백, 선택된 칸은 흰 알약에 ink 글자와 Segment lift, 선택되지 않은 칸은 mute 글자 700 13px.

### Cards / Containers
- **Corner Style:** 18px.
- **Background:** panel.
- **Shadow Strategy:** 없음(Flat Panel Rule).
- **Border:** 없음. 판 안 행은 hair 1px 구분선.
- **Internal Padding:** 좌우 18px. 목록 판 위아래 4px, 그래프·조절 판 위 14px.

### Inputs / Fields
- **Number input:** 96×44px, 흰 바탕, field 1.5px 테두리, 10px 모서리, 오른쪽 정렬 Barlow 600 22px. 단위(kg)는 mute 14px로 옆에 붙는다.
- **Error:** 테두리가 red-ink로 바뀌고, 행 아래 전폭으로 red-ink 700 13px 문구가 나온다.
- **Select:** 40px 높이, 같은 테두리와 모서리, 700 14px.
- **Range:** 28px 높이 기본 슬라이더에 ink accent.

### Chart
최근 60초 위험도. 72px 높이 캔버스에 ink 2.5px 선과 마지막 점(3.5px 반지름). 70점에 red, 40점에 yellow 점선(3/4) 기준선. 값이 없는 구간은 선을 끊고 0으로 잇지 않는다.

## Do's and Don'ts

### Do:
- **Do** 상태를 바꿀 때 램프와 상태어를 함께 바꾼다. 상태어 목록은 정상/주의/위험/미확정/기울기 단독/경보 꺼짐/센서 오류/연결 대기다.
- **Do** 밝은 바탕 위 상태 글자에는 green-ink, yellow-ink, red-ink를 쓴다.
- **Do** 램프 전환은 140ms steps(1) 두 단계 점등으로 하고, 동작 줄이기에서는 노랑 고리로 대체한다.
- **Do** 바뀌는 숫자는 Barlow 표 숫자로 쓴다.
- **Do** UI 문구를 바꾸면 fonts/build_subset.py로 글꼴 부분집합을 다시 만든다.
- **Do** 새 정보는 480px 기둥 안의 흰 판(18px 모서리, 그림자 없음)에 행으로 추가한다.

### Don't:
- **Don't** 램프 색(green, yellow, red)을 밝은 바탕 위 글자색으로 쓰지 않는다.
- **Don't** 램프를 페이드나 부드러운 전이로 켜고 끄지 않는다.
- **Don't** 모르는 값을 초록이나 0으로 보이게 하지 않는다. 미확정은 노랑 점멸이다.
- **Don't** 데스크톱에서 기둥을 넓히거나 여러 열로 나누지 않는다.
- **Don't** 신호색을 장식이나 일반 버튼에 쓰지 않는다. 주 버튼은 housing 검정이다.
