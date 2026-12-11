# 크레딧과 출처

## 도구·라이선스 검토 (2026-10-22)

이 표는 로컬 파일과 생성 manifest를 확인한 기록이야. 상업 납품에 필요한 계약·생성 당시 요금제 확인을 대신하지 않아.

| 도구·자료 | 사용처 | 확인한 내용 | 판정 / 후속 조치 |
|---|---|---|---|
| React·React DOM·scheduler | 런타임 UI | 설치본 LICENSE의 MIT 표기 | 고지 보존. 전체 배포 의존성의 notice 대조 필요 |
| Phaser 3.90.0 | 지도·실험 | 설치본 LICENSE.md의 MIT 표기 | 고지 보존 |
| Three.js 0.180.0 | 기존 의존성, 후속3D 준비 | 설치본 LICENSE의 MIT 표기 | 현재2D화면 사용 여부와 최종 번들 확인 |
| Vite·Vitest | 개발·검증 | 설치본 LICENSE.md의 MIT 표기 | 빌드 도구, 포함 notice 보존 |
| TypeScript·sharp | 타입 검사·이미지 최적화 | 설치본 LICENSE의 Apache-2.0 표기 | 배포에 도구를 포함하면 원문·관련 notice 보존 |
| 기존 배경5·NPC5·로고 | 모든 시설·대화·메인 | 사용자 제공 이미지에서 변환·추출 | **권리 근거 미확인: 상업 납품 전 생성서비스·요금제·재사용권 확인** |
| 신규 생성 이미지5 | 지도·연구원·모루·우산·보관함 | OpenAI image generation, 2026-10-22, generated/manifest.json | 생성 계정·요금제·상업 이용 근거 별도 보관 필요 |
| 메인 키아트1 | generated/title-keyart.webp (토리·모루·공방 마을) | Higgsfield GPT Image 2.5, 2026-10-29, 토리·모루 시트와 지도 그림을 참조로 생성. 원본 references/generated/title-keyart/ | 생성 계정·요금제·상업 이용 근거 별도 보관 필요 |
| 지도 걷기 시트2 | generated/walk 연구원·모루 4방향 프레임32 | Canva 이미지 생성, 2026-11-07, 기존 researcher·companion을 참조로 생성. 원본 references/generated/walk, 자르기 scripts/prepare-walk-sprites.mjs | Canva 계정 요금제·AI 생성물 이용 조건 별도 보관 필요 |
| 배경음 2곡 (Suno 생성) | audio/bgm/main-theme.mp3 (시작·지도·활동 반복), audio/bgm/finale.mp3 (엔딩·인증서) | 2026-11-17 사용자가 Suno로 생성해 제공. 프롬프트는 docs/SUNO-BGM-PROMPTS.md | Suno Premier 요금제로 생성(2026-11-18 사용자 확인). 원본은 references/suno 보관, 메인 테마는 반복용 26마디로 편집 |
| Kenney Interface Sounds 1.0 | 선택·놓기·발견·힌트·도구 등 효과음 8종 | 공식 사이트 CC0 표시 및 다운로드 ZIP License.txt 대조 | audio/Kenney-CC0.txt 원문·sources.json 매핑 보존 |
| 지도 악당 효과음 8종 (CC0, Freesound) | audio/map-*.mp3 (공격 휘두름·1~3타·퇴장·등장·접촉·전체 격퇴) | 과학34 공통 효과음 라이브러리(2026-11-17)에서 원본 페이지 CC0 재확인된 파일만 사용 | 아래 「지도 악당 효과음 · 2026-11-17」 표 |
| 성취 카드 그림 6종 (GPT 이미지) | reward-cards/card-{1..6}-*.webp, thumb-{1..6}-*.webp (지도 악당 격퇴 보상) | 2026-11-18 ChatGPT 구독의 Codex 내장 이미지 생성(GPT 이미지). 연구원·모루 그림과 각 공방 배경을 화풍 참조로 붙임 | 아래 「성취 카드 · 2026-11-18」. 생성 계정·요금제·상업 이용 근거 별도 보관 필요 |
| 성취 카드 효과음 5종 (CC0, Freesound) | audio/card-*.mp3 (날아오기·공개·희귀 공개·칸 도착·6장 완성) | 과학34 공통 효과음 라이브러리(2026-11-17)에서 원본 페이지 CC0 재확인된 파일만 사용 | 아래 「성취 카드 · 2026-11-18」 표 |
| 발자국·점프·공방 복구 효과음 5종 (CC0, Freesound·Kenney) | audio/step-1.mp3, step-2.mp3 (지도·시험 길 발자국), jump.mp3 (시험 길 점프), open-door.mp3, open-shine.mp3 (지도에서 공방이 복구될 때) | 과학34 공통 효과음 라이브러리(2026-11-17)에서 원본 페이지 CC0 재확인된 파일만 사용 | 아래 「발자국·공방 복구 소리 · 2026-11-19」 표 |
| 개념 모션 영상 10개 (2026-11-09 교체) | 활동 완료·다시 보기 | HyperFrames 0.9.26(오픈소스 CLI, 로컬 렌더)로 직접 만든 HTML 장면 → FFmpeg. 게임 안 그림(모루·NPC4·우산·보관함·나무 시료)과 Jua 글꼴을 재사용, 새 생성 이미지·음원 없음. 애니메이션 라이브러리 GSAP 3.15.0(GreenSock Standard License, 제작 소스에만 포함, 앱 번들에는 없음) | films/concept-clips(소스·SPEC·REVIEW), concepts/manifest.json |
| SVG 공통 아이콘 | src/components/Icon.tsx | 프로젝트 코드의 직접 작성 SVG | 별도 유료 아이콘 팩 없음 |
| NanumSquare Neo Regular·Bold·ExtraBold (400·700·800) / Jua 400 | NanumSquare Neo는 앱 UI·실험 Canvas, Jua는 기존 개념 영상 제작 | 자체 호스팅 WOFF2. NanumSquare Neo는 NAVER Corporation 저작권 및 SIL OFL 1.1, Jua는 기존 프로젝트에서 SIL OFL 1.1 고지와 함께 재사용 | `fonts/NanumSquareNeo-OFL.txt`·`fonts/Jua-OFL.txt` 원문과 저작권 고지 보존. 글꼴 적용 검증: `docs/FONT-QA-20261111.md` |

미확인 에셋 권리를 해결하기 전 **상업 배포 승인 완료로 판단하지 않아**. 기본 이미지는 학습용 재현 그림으로, 실제 재료의 성질이나 실험 결과를 보장하는 사진이 아니야.

## 기존 사용자 제공 이미지 매핑

원본은 references/images에 보존하고 scripts/prepare-assets.mjs로 최적화했어. 실제 변환 위치는 assets/manifest.json에 기록되어 있어.

| 배포 파일 | 제공 원본 | 처리 |
|---|---|---|
| backgrounds/stage-1.webp | chatgpt_generated_034.png | 1440px, WebP quality80 |
| backgrounds/stage-2.webp | chatgpt_generated_041.png | 동일 |
| backgrounds/stage-3.webp | chatgpt_generated_038.png | 동일 |
| backgrounds/stage-4.webp | chatgpt_generated_042.png | 동일 |
| backgrounds/stage-5.webp | chatgpt_generated_043.png | 동일 |
| characters/moru.webp | chatgpt_generated_051.png | 단일 캐릭터 추출, 240px, WebP |
| characters/dandani.webp | chatgpt_generated_052.png | 동일 |
| characters/banguli.webp | chatgpt_generated_053.png | 동일 |
| characters/barami.webp | chatgpt_generated_054.png | 동일 |
| characters/tori.webp | chatgpt_generated_055.png | 동일 |
| logo.webp | chatgpt_generated_050.png | 투명 여백 정리, 900px, WebP |

이 파일 이름만으로 AI 생성 도구·원저작자·생성일·상업 이용 허가가 입증되는 것은 아니야. 사용자 제공 자료의 출처와 권리 근거는 납품 담당자가 확인할 항목이야.

## 이번 신규 생성 이미지

생성 도구: OpenAI image generation. 생성일: 2026-10-22. 게임 참조 파일은 D: 프로젝트 안에 있어. 생성 원본·선택 출력·해상도·투명도 매핑은 generated/manifest.json을 봐.

| 파일 | 최적화 크기 | 목적 |
|---|---|---|
| generated/workshop-island.webp | 1536×1024 | 2.5D 픽셀 RPG 지도 |
| generated/researcher.webp | 256×384, alpha | 지도 주인공 |
| generated/companion.webp | 256×384, alpha | 모루 동료 |
| generated/umbrella.webp | 900×900, alpha | 우산 기본 그림·후속3D 기준 |
| generated/invention.webp | 900×900, alpha | 보관함 기본 그림·후속3D 기준 |

프롬프트 문서와 독립 캔버스는 docs/3d-image-prompts.md·html에 있어. 후속 부품8개·GLB는 이번 생성 완료 목록에 포함하지 않아. AI 생성 결과는 별도 상표·캐릭터·저작물과의 충돌 검토가 필요할 수 있으며, 이 문서는 법률 판정이 아니야.

## 학습 자료와 표현

- 2026-11-12 유리 용기, 나무토막, 손펌프, 공기주머니의 팽창 전후 그림 5개를 OpenAI 기본 이미지 생성 도구로 새로 제작했어. 원본은 외장 SSD의 `references/generated/science-20261112`에 보존했고 투명 여백을 정리한 WebP를 게임에 적용했어. 생성 프롬프트·크기·사용 화면·변환 기록은 `generated/manifest.json`에 있어. 물높이, 공기 이동, 재료 판정과 글자는 코드가 표현해.
- 2026-11-21 S01 「연필의 재료 찾기」의 연필 분해도 한 장을 Codex 기본 이미지 도구(GPT 이미지, 유료 요금제)로 새로 만들어 흑연심·나무 몸통·금속 띠·고무 지우개 네 조각(`generated/pencil/*.webp`)으로 잘랐어(같은 날 흑연심을 넣어 한 번 더 생성). 프롬프트와 원본은 `references/generated/pencil-20261121/`, 자르기는 `scripts/prepare-pencil-parts.mjs`. 조각 이름과 재료 칸 글자는 코드가 그려.
- 2026-11-21 그림 카드: Codex 기본 이미지 도구(GPT 이미지, 유료 요금제)로 재료·부품·물건 그림 5장과 3D 시험 길의 단단이 1장을 새로 만들어 잘라 썼어(`generated/cards/*.webp`, `run-stage/dandani-cheer.webp`). 프롬프트와 원본은 `references/generated/cards-20261121/`, 자르기는 `scripts/prepare-picture-cards.mjs`. 카드 이름 글자는 코드가 그려.
- 2026-12-01 세부 활동 그림: Codex 기본 이미지 도구(GPT 이미지)로 그림 6장을 새로 만들어 12조각으로 잘라 썼어(`generated/cards/balloon·bottle·ice·stone-water·raincoat·bicycle·water-height·fair-drop·cup-tissue·raindrop·rainstreak·rainsplash.webp`). 의뢰 문제 옆 그림(S03-a, S06-a, S07-a·c, S08-a, S09-c, S10-c), S07-c 보기 그림, S02 주문 제작의 빗방울에 써. 프롬프트와 원본은 `references/generated/cards-20261201/`, 자르기는 `scripts/prepare-picture-cards.mjs cards-20261201`. 글자는 코드가 그려.
- 2026-12-02 S03 실험 도구 그림: Codex 기본 이미지 도구(GPT 이미지)로 손전등·누름판·스포이트·표시 받침을 한 장 만들어 잘라 썼어(`generated/cards/tool-*.webp`). 원본·프롬프트 `references/generated/cards-20261202/`. 같은 날 글을 바꾼 대사 5줄(모루 힌트 3줄, 단단이 의뢰 2줄)은 같은 ElevenLabs 목소리로 다시 만들었어(`audio/npc-elevenlabs/*-v2.mp3`, 기록 `docs/VOICE-FILL-20261118.json`).
- 성취기준별 목표, 관찰할 증거, 새 상황 문제, 과학 표현의 범위와 출처를 `docs/screen-spec.json`의 화면별 `learning`에 연결했어. 실제 교사 검토 상태는 별도 항목으로 보존했어.

- 사용자 제공 샘플과 기존 기획을 참고했어. 샘플 화면을 학생의 조작 가능한 UI처럼 배경에 그대로 붙이지 않았어.
- 성취기준 세 문장과 해설은 경기도교육청 「초등 깊이있는 수업 프레임워크」 부록, 3~4학년군(2024) PDF 77쪽 본문과 직접 대조했어. 출처 URL·문구는 docs/PRD.md의 대조 기록에 있어. 게임만으로 성취기준 전체 달성을 판정하지 않아.
- 재료의 성질은 게임에 명시한 시료와 조건의 단순화된 탐구 모형이야. 실제 모든 재료·제품에 일반화하지 않아.
- 학생 기록은 서버에 전송하지 않고 현재 브라우저에 저장해. 설정 초기화로 이 게임의 기록만 지울 수 있어.

## 고지 범위

기획·제작: 옐샘 & ⓒ 아이스크림미디어.

프로젝트 자체 제작물의 무단 복제·재배포·판매를 금지해. 이 문구는 제3자 코드·자료의 권리를 새로 주장하는 의미가 아니야.

외부 라이브러리·자료에는 각 원저작자의 라이선스가 우선 적용돼. 최종 배포물에 필요한 저작권·라이선스 원문을 함께 보존해.

## 런타임 MIT 라이브러리 고지

### React / React DOM / scheduler

```text
MIT License

Copyright (c) Meta Platforms, Inc. and affiliates.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### Phaser

```text
The MIT License (MIT)

Copyright (c) 2024 Richard Davey, Phaser Studio Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

### Three.js

```text
The MIT License

Copyright © 2010-2025 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

## 로컬 Jua 글꼴

기존 1udangtangtang 프로젝트의 Jua 글꼴을 재사용했어. 아래 파일 세 개가 이번 프로젝트에 함께 복사된 것을 확인했어.

- fonts/jua-korean-400.woff2
- fonts/jua-latin-400.woff2
- fonts/Jua-OFL.txt

저작권 표기: Copyright (c) 2017 Woowahan Brothers Corp., Reserved Font Name “Jua”. 배포 표기는 Google Fonts, 라이선스는 SIL Open Font License 1.1이야. 글꼴과 함께 복사한 fonts/Jua-OFL.txt에 원문 고지를 보존했어.

## 2026-10-22 · 효과음과 개념 모션 영상 추가

- 원저작자: Kenney (www.kenney.nl), Interface Sounds 1.0, CC0 1.0.
- 공식 출처: https://kenney.nl/assets/interface-sounds
- 받은 원본: references/audio/kenney_interface-sounds.zip (License.txt 포함).
- 배포 고지: audio/Kenney-CC0.txt, 원본 파일 매핑: audio/sources.json.
- MP3 변환과 음량 정규화: 로컬 FFmpeg. 효과음은 UI 피드백용이며 실제 물·공기 녹음이라고 표시하지 않아.
- 자체 개념 클립: concepts/S01~S10의 WebM·MP4·WebP. 직접 작성한 도형이고 별도 유료 영상 소스·AI 영상 생성 서비스는 쓰지 않았어. FFmpeg 실행 파일은 배포하지 않아.
- 다람쥐 힌트 친구는 기존 generated/companion.webp를 지도·활동·영상 자막에 일관되게 활용했어. 새 이미지 생성·외부 캐릭터 구입은 하지 않았어.


## 2026-11-11 앱 글꼴 통일

본문·제목·버튼·입력란·실험 Canvas 라벨은 NAVER NanumSquare Neo Regular/Bold/ExtraBold 자체 호스팅 WOFF2를 사용한다. SIL Open Font License 1.1 원문은 fonts/NanumSquareNeo-OFL.txt에 포함한다. 기존 Jua 라이선스는 이미 렌더된 개념 영상의 출처 기록을 위해 보존하며, 영상 속 글자는 이번 UI 글꼴 변경에 포함하지 않는다.

## NPC 대화 확장 · 2026-11-12

- `npc-expressions/`의 모루·단단이·방울이·바람이·토리 반신 초상은 기존 캐릭터를 참고해 Codex image_gen으로 생성했다. 640×640 투명 WebP의 기본·생각·기쁨 표정을 대사별로 한 프레임씩 표시한다.
- `audio/npc-elevenlabs/`의 의뢰·복구 발화 20줄은 ElevenLabs v4 한국어 라이브러리 음성으로 생성했다. 캐릭터마다 일관된 voice ID를 사용하며 원문과 생성 정보는 같은 폴더 manifest.json에 기록했다. 생성 당시 ElevenLabs Starter 유료 요금제를 구독 중이었다(상업 이용 가능, 2026-11-18 사용자 확인).
- 생성 원본과 로컬 검수 기록은 외장 프로젝트 `output/npc-dialogue-expanded-20261112/`에 보관한다.

## 시작 이야기 음성 · 2026-11-14

- 모루와 방울이의 시작 이야기 음성은 각각 기존 합성 캐릭터 음원을 참조해 Higgsfield에서 생성했다. 대사와 배포 파일 정보는 `audio/npc-higgsfield/manifest.json`에 기록한다. 토리의 기존 음원은 유지했다.
- (2026-11-18 목소리 통일) 모루·방울이 시작 이야기는 각자의 ElevenLabs 목소리(모루 Klamon, 방울이 Jisun)로 다시 만든 `audio/npc-elevenlabs/moru-story.mp3`, `banguli-story.mp3`를 재생한다. 엔딩 문구 3줄은 토리(Aria) 목소리 `tori-ending-0~2.mp3`. 원문·voiceId·받아쓰기 검수·SHA-256은 `docs/VOICE-FILL-20261118.json`. `npc-higgsfield/`의 예전 파일은 더 이상 재생하지 않는다(파일만 남김).

## 학습 흐름 그림 · 2026-11-17

- `generated/materials/`의 재료 시료 6종(나무·금속·유리·투명 플라스틱·불투명 플라스틱·고무)과 `generated/quests/`의 공방별 새 의뢰 그림 5장, 실험대 배경 `generated/lab-bench.webp`는 메인 키아트를 화풍 참조로 붙여 ChatGPT 구독의 Codex 내장 이미지 생성(GPT 이미지)으로 만들었다. 글자·인물은 넣지 않았다.
- 엔딩 공방 장치 5종(`generated/workshops/`)과 주문 제작 소품(`generated/maker/`: 천 조각·바람개비·별 받침대·작업대·플라스틱 판·나무 받침)도 같은 방식으로 만들었다(원본 `workshops.png`, `maker-props.png`).
- 원본 PNG는 `references/generated/ux-20261116/`, 자르기·WebP 변환은 `scripts/prepare-flow-art.mjs`로 다시 만들 수 있다. 상업 이용 근거(ChatGPT 요금제·이미지 약관)는 계정 기록과 함께 별도 보관이 필요하다.

## 지도 악당 효과음 · 2026-11-17

`_shared/sfx-library-20261117`(과학34 공통 효과음 라이브러리)에서 고른 파일을 이름만 바꿔 `audio/`에 복사했다. 라이브러리 처리는 앞뒤 무음 제거·짧은 페이드·음량 정규화(목표 -18 LUFS)·모노 MP3이며 피치·속도는 바꾸지 않았다. 모두 원본 페이지에서 CC0을 다시 확인한 파일이다(라이선스: https://creativecommons.org/publicdomain/zero/1.0/).

| 배포 파일 | 쓰임 | 라이브러리 파일 | 원본 제목 · 만든 사람 | 출처 |
|---|---|---|---|---|
| audio/map-swing.mp3 | 공격 버튼을 누를 때 휘두름 | sfx/attack-swing-03.mp3 | SWOSH-01 · qubodup | https://freesound.org/people/qubodup/sounds/59988 |
| audio/map-hit-1.mp3 | 1타 명중(나무 똑) | sfx/wood-knock-01.mp3 | Wood knock · Raclure | https://freesound.org/people/Raclure/sounds/405549 |
| audio/map-hit-2.mp3 | 2타 명중(금속 챙) | sfx/metal-clank-02.mp3 | Metallic Clank 1 · HenKonen | https://freesound.org/people/HenKonen/sounds/682148 |
| audio/map-hit-3.mp3 | 3타 명중(묵직한 타격) | sfx/hit-heavy-03.mp3 | body_hit · insanity54 | https://freesound.org/people/insanity54/sounds/276600 |
| audio/map-exit.mp3 | 악당 퇴장(퍽 사라짐) | sfx/villain-exit-03.mp3 | Dry Puff · valeofhearts | https://freesound.org/people/valeofhearts/sounds/532234 |
| audio/map-appear.mp3 | 새 악당 첫 등장(작게) | sfx/villain-appear-02.mp3 | Mouth Pop 1 · michorvath | https://freesound.org/people/michorvath/sounds/269501 |
| audio/map-bump.mp3 | 아군이 악당에 닿아 움찔(고무 보잉) | sfx/hit-light-04.mp3 | Funny Boing · se2001 | https://freesound.org/people/se2001/sounds/543641 |
| audio/map-victory.mp3 | 모든 악당 격퇴, 피날레 영상 직전 | sfx/victory-jingle-04.mp3 | game-win · mickleness | https://freesound.org/people/mickleness/sounds/269198 |

기존 효과음 설정(음소거·효과음 크기·탭 숨김·인물 목소리/영상 재생 중 정지)을 그대로 거친다. 지도 피날레 영상은 소리 없이 재생되므로 승리 징글과 겹치지 않는다.

## 성취 카드 · 2026-11-18

지도 악당을 물리치면 받는 카드 6장(공방 5장 + 중앙 코어 보너스 1장)이다. 화면 구성과 연출은 과학34 공통 모듈 `src/reward-cards.js`·`reward-cards.css`(프로젝트 자체 제작, 외부 의존성 없음)를 고치지 않고 복사했다.

- 카드 그림 6종(`reward-cards/card-{1..6}-*.webp` 640×960, `thumb-{1..6}-*.webp` 96×144)은 ChatGPT 구독의 Codex 내장 이미지 생성(GPT 이미지)으로 만들었다. 연구원·모루 전신 그림과 걷기 프레임, 각 공방 배경을 화풍 참조로 붙였고 글자 없이 생성했다. 테두리·별·이름은 코드로 올린다. 상업 이용 근거(ChatGPT 요금제·이미지 약관)는 계정 기록과 함께 별도 보관이 필요하다.
- 효과음 5종은 `_shared/sfx-library-20261117`(과학34 공통 효과음 라이브러리)에서 이름만 바꿔 `audio/`에 복사했다. 라이브러리 처리는 지도 악당 효과음과 같고(앞뒤 무음 제거·짧은 페이드·음량 정규화·모노 MP3, 피치·속도 변경 없음), 모두 원본 페이지에서 CC0을 다시 확인한 파일이다(라이선스: https://creativecommons.org/publicdomain/zero/1.0/).

| 배포 파일 | 쓰임 | 라이브러리 파일 | 원본 제목 · 만든 사람 | 출처 |
|---|---|---|---|---|
| audio/card-whoosh.mp3 | 카드가 날아올 때·칸으로 들어갈 때 휙 | sfx/wind-whoosh-03.mp3 | Slow Swosh 40 · qubodup | https://freesound.org/people/qubodup/sounds/60027 |
| audio/card-reveal.mp3 | 카드 공개(별 1~3개) | sfx/reward-01.mp3 | Fantasy_ui_Button_3 · ZenithInfinitiveStudios | https://freesound.org/people/ZenithInfinitiveStudios/sounds/376745 |
| audio/card-epic.mp3 | 카드 공개(홀로·레전드·보너스) | sfx/reward-03.mp3 | Achievement Happy Beeps Jingle · CogFireStudios | https://freesound.org/people/CogFireStudios/sounds/619838 |
| audio/card-slot.mp3 | 카드가 칸에 도착 | sfx/pickup-01.mp3 | item-pickup-v1 · DeltaCode | https://freesound.org/people/DeltaCode/sounds/678384 |
| audio/card-complete.mp3 | 6장 완성 축하 | sfx/victory-jingle-01.mp3 | Game Success Fanfare Short · el_boss | https://freesound.org/people/el_boss/sounds/677858 |

기존 효과음 설정(음소거·효과음 크기·탭 숨김·인물 목소리/영상 재생 중 정지)을 그대로 거친다. 지도 피날레의 승리 징글이 시작되면 카드 완성 징글은 멈춘다.


## 발자국·공방 복구 소리 · 2026-11-19

`_shared/sfx-library-20261117`(과학34 공통 효과음 라이브러리)에서 이름만 바꿔 `audio/`에 복사했다. 라이브러리 처리는 지도 악당 효과음과 같고(앞뒤 무음 제거·짧은 페이드·음량 정규화·모노 44.1 kHz MP3, 피치·속도 변경 없음), 모두 라이브러리 `manifest.json`에 원본 페이지 CC0 재확인(2026-11-17)이 기록된 파일이다(라이선스: https://creativecommons.org/publicdomain/zero/1.0/).

| 배포 파일 | 쓰임 | 라이브러리 파일 | 원본 제목 · 만든 사람 | 출처 |
|---|---|---|---|---|
| audio/step-1.mp3 | 지도·시험 길(S03) 발자국(번갈아 재생) | sfx/step-01.mp3 | Footstep on Stone · sgossner | https://freesound.org/people/sgossner/sounds/197778 |
| audio/step-2.mp3 | 지도·시험 길(S03) 발자국(번갈아 재생) | sfx/step-02.mp3 | concrete footstep 4 · Yoyodaman234 | https://freesound.org/people/Yoyodaman234/sounds/166506 |
| audio/jump.mp3 | 시험 길(S03) 점프 | sfx/wind-whoosh-02.mp3 | swosh windy 36 · qubodup | https://freesound.org/people/qubodup/sounds/60023 |
| audio/open-door.mp3 | 지도에서 공방이 복구되어 보일 때(딸깍 열림) | sfx/open-01.mp3 | maximize_008 · Kenney (Interface Sounds 1.0) | https://kenney.nl/assets/interface-sounds |
| audio/open-shine.mp3 | 위 소리 0.12초 뒤 작은 종소리 | sfx/twinkle-03.mp3 | Fantasy_ui_Button_2 · ZenithInfinitiveStudios | https://freesound.org/people/ZenithInfinitiveStudios/sounds/376746 |

발자국은 재생할 때마다 속도를 ±6% 안에서 바꾼다(파일은 그대로). 음소거·효과음 크기·탭 숨김을 따르고, 인물 목소리가 나오는 동안에는 절반 크기로 난다.

## 활동 효과음 4종 · 2026-12-01

`_shared/sfx-library-20261117`(과학34 공통 효과음 라이브러리)에서 이름만 바꿔 `audio/`에 복사했다(추가 가공 없음). 모두 라이브러리 `manifest.json`에 원본 페이지 CC0 재확인(2026-11-17)이 기록된 파일이다(라이선스: https://creativecommons.org/publicdomain/zero/1.0/).

| 배포 파일 | 쓰임 | 라이브러리 파일 | 원본 제목 · 만든 사람 | 출처 |
|---|---|---|---|---|
| audio/record.mp3 | 관찰한 것이 기록될 때(S01 부품, S03 시료, S04 재료 결정, S07·S08 컵) | sfx/correct-01.mp3 | confirmation_001 · Kenney (Interface Sounds 1.0) | https://kenney.nl/assets/interface-sounds |
| audio/deliver.mp3 | 주문 제작품을 주민에게 전달할 때 | sfx/reward-02.mp3 | Fantasy_ui_Button_6 · ZenithInfinitiveStudios | https://freesound.org/people/ZenithInfinitiveStudios/sounds/376748 |
| audio/map-hit-1.mp3 (knock) | S05 나무토막을 용기에 놓을 때(2026-12-01 같은 파일이라 지도 1타 소리 파일을 함께 씀) | sfx/wood-knock-01.mp3 | Wood knock · Raclure | https://freesound.org/people/Raclure/sounds/405549 |
| audio/clink.mp3 | S05-a 쇠구슬이 넓은 그릇에 닿을 때 | sfx/glass-clink-01.mp3 | glass; clink; cheers · viwright2112 | https://freesound.org/people/viwright2112/sounds/630377 |

의뢰를 세 번째 틀려 함께 풀 때는 기존 `hint` 소리를 쓴다. 음소거·효과음 크기·탭 숨김을 따르고, 한 번에 하나만 나는 UI 소리 줄에 든다.

### 인증서 테두리 · 2026-11-22

`certificate-frame-20261122.webp`는 Codex 기본 이미지 도구(GPT 이미지)로 생성했습니다. 공방 도구·재료병·천·나무·금속을 넣은 글자 없는 테두리이며, 생성 1회입니다. 원본과 프롬프트는 `references/generated/certificate-20261122/`에 보관합니다. 인증서 글자·빈칸·도장은 앱 코드로 표시합니다.

## 모래 붓기 질감 · 2026-11-25

`generated/sand-quartz.webp`는 Codex 기본 이미지 도구(GPT 이미지)로 만든 고운 마른 석영 모래의 접사 질감이다. 640×640 WebP로 변환해 활동 06의 용기 안쪽 모래에 사용한다.

## 다듬은 파일 · 2026-12-05

새로 만든 그림·음원·모델은 없다. 이미 있던 파일만 다듬었고 출처와 권리는 그대로다(유료 생성 도구는 쓰지 않음).
- `models/umbrella.glb`, `models/box.glb`: Meshy 원본(`references/models/meshy-20261121/`)을 Blender 5(로컬, 화면 없이 실행)로 다듬었다. 우산 살·대는 다시 만들고 표면·텍스처를 정리한 뒤 gltfpack으로 다시 압축했다. 스크립트는 `scripts/meshy/upgrade-parts.py`.
- `story/intro.mp4`, `story/outro.mp4`: 같은 영상을 ffmpeg(x264 2패스, 1080p)로 다시 압축했다. 원본은 `references/story-originals-20261205/`.
- `audio/npc-elevenlabs/`의 의뢰·복구·환영 대사 19개: 다른 대사보다 3~8 LU 작아서 음량만 맞췄다(ffmpeg 게인과 피크 리미터, 소리 내용은 그대로). 원본은 `references/voice-originals-20261205/`.

## S08 바람개비 3D 모형 · 2026-12-07

- `models/pinwheel.glb`: 직접 만든 모형이다. Blender 5.2(로컬, 화면 없이 실행)에서 `scripts/blender/pinwheel.py`로 처음부터 빚었다. 외부 모형·그림·텍스처·생성 도구는 쓰지 않았고 재질 색만 썼다(삼각형 3,416개, 노드 `Rotor`·`Pin`·`Stand`).

## S06 주문 제작 그릇과 재료 그림 · 2026-12-11

- `generated/carry/`의 7장(둥근 유리 그릇 `bowl-round.webp`, 네모 유리 그릇 `bowl-square.webp`, 젤리 `jelly.webp`, 스펀지 `sponge.webp`, 꿀이 담긴 둥근 그릇 `honey-round.webp`, 꿀이 담긴 네모 그릇 `honey-square.webp`, 꿀 줄기 `honey-stream.webp`)은 메인 키아트와 기존 실험 유리컵 그림을 화풍 참조로 붙여 ChatGPT 구독의 Codex 내장 이미지 생성(GPT 이미지)으로 만들었다. 글자·인물은 넣지 않았다.
- 원본 PNG는 `references/generated/carry-20261211/sheet-a.png`, `sheet-b.png`다. 자르기·WebP 변환은 `scripts/prepare-carry-art.cjs`로 다시 만들 수 있다. 상업 이용 근거(ChatGPT 요금제·이미지 약관)는 계정 기록과 함께 별도 보관이 필요하다.

## 공기 물대포 그림 · 2026-12-11

- `generated/cannon/`의 13장(종이 상자 `paper-box.webp`, 그물 주머니 `net-bag.webp`, 플라스틱 병 `bottle.webp`, 나무 마개 `stopper-wood.webp`, 휴지 뭉치 `stopper-tissue.webp`, 고무 마개 `stopper-rubber.webp`, 마른·싱싱한 화분 `plant-dry.webp`·`plant-fresh.webp`, 먼지 낀·깨끗한 창문 `window-dusty.webp`·`window-clean.webp`, 먼지 낀·깨끗한 현미경 `microscope-dusty.webp`·`microscope-clean.webp`, 완성된 물대포 `water-cannon.webp`)과 의뢰 그림 `generated/quests/quest-5.webp`, 성취 카드 `reward-cards/card-5-invention.webp`·`thumb-5-invention.webp`는 메인 키아트와 기존 병·펌프·의뢰 그림(카드는 기존 카드 5)을 화풍 참조로 붙여 ChatGPT 구독의 Codex 내장 이미지 생성(GPT 이미지)으로 만들었다. 카드는 기존 두 캐릭터·공방 배경·구도를 유지하고 가운데 물건만 물대포로 바꿨다. 새 그림에는 글자·인물을 넣지 않았다(카드는 기존 캐릭터만).
- 원본 PNG는 `references/generated/cannon-20261211/`의 `sheet-props.png`, `net-bag.png`, `sheet-targets.png`, `water-cannon.png`, `quest-5b.png`, `card-5.png`이고, 바꾸기 전 파일은 같은 폴더 `old/`에 있다. 자르기·WebP 변환은 `scripts/prepare-cannon-art.cjs`로 다시 만들 수 있다. 상업 이용 근거(ChatGPT 요금제·이미지 약관)는 계정 기록과 함께 별도 보관이 필요하다.

### 공기 물대포 장치 그림 (둘째 묶음) · 2026-12-11

- S09·S10 장치를 화면에서 선으로 그리던 것을 그림으로 바꿨다. `generated/cannon/`의 12장: 세로 관 `riser.webp`, 노즐 `nozzle.webp`, 집게 `clip.webp`·`clip-open.webp`, 물통 `jug.webp`, 받침대 `stand.webp`, 탁자 `table.webp`, 물보라 `splash.webp`, 바람 `puff.webp`, 물웅덩이 `puddle.webp`, 반짝임 `sparkle.webp`, 제작소 벽 `workshop-wall.webp`. 완성된 물대포 그림(`water-cannon.png`)을 화풍 참조로 붙여 ChatGPT 구독의 Codex 내장 이미지 생성(GPT 이미지)으로 만들었다. 글자는 그림에 넣지 않았다.
- 원본 PNG는 `references/generated/cannon-rig-20261211/`의 `sheet-rig.png`(관·노즐·호스·집게·물통·받침대), `sheet-fx.png`(탁자·물보라·바람·물웅덩이·열린 집게·반짝임), `scene-wall.png`이다. 자르기·WebP 변환은 `scripts/prepare-cannon-rig-art.cjs`. 시트의 호스 그림은 쓰지 않았다(펌프 꼭지에서 마개까지 자리에 맞춰 이어야 해서 화면에서 같은 색 선으로 그린다). 물 높이·공기 점·물줄기도 움직여야 해서 그림 위에 그린다.
- 상업 이용 근거는 위 첫 묶음과 같다.
