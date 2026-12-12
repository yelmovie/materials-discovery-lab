# 인계 · 2026-12-12 (갤럭시 폴드 가로: 3D·카드 늦게 뜸, 잘림, 3D 대신 2D, 악당 퇴치 안내, S10 물대포 막힘)
사용자가 폴드(펼친 가로, 화면 약 829×554 CSS px)에서 운영 주소를 써 보고 알려 준 다섯 가지. 실제 기기에서는 보지 못했고, 소리 끈 헤드리스 크롬(터치 흉내)으로 확인했다. 점검 스크립트·기록은 `.tmp/fold-fix-20261212/`(커밋 안 함).
- **A 늦게 뜸**: 3D 코드와 모형(우산 506 KB·상자 738 KB), 3D 시험 길 그림(약 2.6 MB), 카드 그림(110~160 KB)을 그 화면이 열린 뒤에야 받기 시작했다. → 「미리 생각」 단계부터 미리 받는다(`ObjectViewport.preloadObjectModel`, `run-stage/engine.warmRunStage`), 악당이 지도에 나와 있는 동안 카드 그림을 받아 두고 카드는 그림이 준비된 뒤에 뜬다(`reward-card-set.tsx`, 최대 8초 기다림은 그대로). 오프라인 미리 받기(568개·46 MiB)는 한꺼번에 받던 것을 두 개씩 낮은 우선순위로, 받은 것은 건너뛰게 바꿨다(`scripts/prepare-offline.mjs`). 같은 느린 서버(8 Mbps, 첫 방문)에서 S01 탐구→3D 3.8초 → 0.8초, S03 3D 길 2.9초 → 0.1초, 카드가 빈 채 보인 시간 0.7초 → 0초. 워커를 끄고 켠 차이는 이 측정에서 없었다(미리 받기가 느린 원인이라는 근거는 못 얻음).
- **B 잘림**: 손가락 확대가 허용돼 화면이 밀려 있었다(`index.html` viewport, `html{touch-action:pan-x pan-y}`로 막음 — 확대 기능이 없어진다). 높이 521~640px에서 S06 운반대 그릇·알약 글·답 단추가 잘리던 것(`carry-mission.css`), 좁은 도구 칸에서 문장 선택지가 두세 글자씩 꺾이던 것(S03·S05·S07, `activity-stages.css`에서 칸이 10.5글자보다 좁으면 한 칸으로), S03 재료 단추 글 넘침, 카드 화면 글이 카드와 겹침(`reward-card-set.css`), 엔딩 「연출 건너뛰기」가 화면 밖(`styles.css`)을 고쳤다. 전수 점검(48장면 × 8크기) 잘림·겹침·좁은 줄바꿈: 운영 전 768×515 18 · 800×540 23 · 829×554 22 · 884×590 12 · 922×617 9 · 1024×768 6 · 1180×820 1 · 1280×800 0 → 고친 뒤 모두 0. 세지 않은 것: 끌어 보는 지도의 화면 밖 점, 설정 창 스크롤 안 항목, 보관함 작은 카드 이름 세 줄.
- **C 3D 대신 2D**: 운영에서 S01 3D는 열렸다(재현 안 됨). S03은 3D 길이 한 번 실패하면 그 방문 내내 2D로 남고 「3D 시험 길로 하기」 단추도 사라졌다(코드로 확인, 기기에서 실패한 이유는 추정). → 한 번은 조용히 다시 열어 보고, 실패해도 단추는 남긴다(`Activities.tsx`). S01·S02·S04 모형도 한 번 다시 받는다. WebGL이 없는 기기만 2D로 남는다.
- **D 악당 퇴치 안내**: 악당이 남아 있어도 아래 큰 단추는 다음 공방만 가리켰다. → 「악당 물리치고 카드 받기 n/3」 큰 단추(누르면 걸어가서 한 번 공격), 다음 공방 단추는 그동안 작고 조용하게, 모루 길 안내 글도 악당·카드 이야기로(`App.tsx`, `map-play.walkToFoe`, `glass-surfaces.css`). 대결 방식·저장은 그대로.
- **E S10 물대포**: 논리 오류가 아니었다(여섯 순서 모두 3/3). 렌즈에 물을 쏜 뒤처럼 채운 것을 바꿔야 할 때도 펌프만 빛나서, 빛나는 단추만 따라가면 끝없이 같은 실패를 했다(운영에서 재현). → 실패한 뒤에는 바꿀 채우기 단추(물/공기)만 빛나고 펌프는 꺼진다(`WaterCannon.tsx`, `model.shotSwap`). 여섯 순서 + 사이사이 실패를 `tests/domain.test.ts`에, 화면 확인을 `tools/check-water-cannon.mjs`에 남겼다.
- 확인: 타입 검사·테스트 681개·빌드 통과. 로컬 빌드에서 `check-water-cannon`·`check-map-walk`·`check-s06-carry`·`check-card-moves`·`check-s08-tilt`·`check-s06-sand` 통과, `check-final-review` 1024×768 전체 흐름 PASS. 폴드 크기 829×554 전체 흐름도 PASS. 지도 흐름(악당 단추 → 세 번 공격 → 그림 든 카드 → 다음 공방 단추 복귀)과 3D 길 실패 흉내(다시 열기·단추 남음)도 확인. `check-run-stage`·`check-s04-placement`는 고치기 전 빌드에서도 같은 자리에서 멈춘다(12-11 「미리 생각」 단계와 그 뒤 바뀐 화면을 모르는 낡은 도구, 손대지 않음).
남은 것: 실제 폴드 기기 확인. 지도 길 안내 새 글 「○○ 옆에 재료 바꿔치기 봇이 나타났어요. 아래 단추로 세 번 물리치면 성취 카드를 받아요.」는 녹음이 없다(글만 나옴). 옛 python 점검 도구는 돌리지 않았다.
배포: 2026-12-12 `eefeed3`, Workers `materials-discovery-lab` 버전 02bff260-73d0-4ff1-b905-af038ae58685(`KEEP_DOCS=1 deploy.sh 09 "9 things" worker-cfg materials-discovery-lab`). `cmp.sh` 주 번들·Activities 청크·index MATCH, sw.js 일치, outro Range 206. 운영에서 E(여섯 순서·빛나는 단추 따라가기)·D(829×554, 1024×768)·C(3D 길 실패 흉내) 확인 통과, 전수 점검 48장면 × 8크기 0건. 운영 측정(922×617, 느린 회선 흉내): 카드 빈 그림 379→2 ms, S01 3D 6760→5617 ms, S03 3D 길 6651→6095 ms(「미리 생각」을 건너뛰고 바로 연 경우라 미리 받기 효과는 적다).

# 인계 · 2026-12-11 (S08 컵 살짝 기울이기 · 지도 걷기 · S06 붓기·운반대 · 카드 놓기 · 시료→재료) — 커밋 6c80833, 운영 배포
- S08: 「컵 위 구멍 열기」 → 「컵 살짝 기울이기」(사용자 선택). 근거: 표준 교과 실험은 구멍 없는 컵을 곧게 넣으면 휴지가 마르는 것, 기울이면 올라간 입구 가장자리로 공기가 기포로 빠지고 그만큼 물이 들어온다. 그림은 입구 가운데를 축으로 -16° 기울였다 다시 세워(`matter-lab.css` cup-tilt) 끝에는 곧게 선 두 컵을 같은 깊이에서 비교한다. 저장 필드 `ventOpen`·`checkpoints.open` 이름은 옛 기록 호환 때문에 그대로(뜻만 「기울임」).
- S08 문구·예상·S08-a 카드(기울인 컵 SVG)·E04·screen-spec·교사 검토표·개념 영상 S08(기울이기·가장자리 기포, 자막 다시 입힘, 자막 없는 전 원본 `_scratch/.../src/S08.before-tilt-20261211.mp4`) 교체. 음성 6줄(moru-concept-S08-2·3·summary, moru-hint-26·27·29) 모루 Klamon eleven_v4 새 녹음, 받아쓰기 6줄 모두 글자 일치, -17.5 LUFS. flow `khvQXK4JWgYhw4yaudcF`.
- 지도: 「활동 시작」이 연구원을 문까지 걷게 한 뒤 들어간다(`App.tsx` walkThenStart·nextEntry·directDoor). S06 물은 「물 붓기」 한 번으로 세 용기 자동. S06 주문은 젤리·꿀·스펀지를 하나씩 옮겨 모양을 보고 고체/액체 판단(GPT 그림 `public/assets/generated/carry/`, 옛 기록 이전). 새 의뢰 카드는 칸 안에 들어가 보이고 다시 집을 수 있다. 화면의 「시료」→「재료」.
- 확인: 타입 검사·테스트 983개·빌드 통과. 헤드리스 크롬 `check-s08-tilt`·`check-map-walk`·`check-s06-carry`·`check-card-moves` 로컬 ALL OK, 운영 주소에서 `check-s08-tilt`·`check-map-walk` ALL OK, 운영 S08.mp4·새 음성·운반대 그림 SHA 일치.
남은 것: 음성과 이어져 그대로 둔 줄 — 「시료」 3줄(moru-hint-50·60, dandani-run-light), S06 힌트 「누르는 동안 붓기」(moru-hint-23), 지도 안내 5줄(「활동 시작 버튼을 누르면 바로…」), 방울이 S06 의뢰 2줄(운반대 문구). 고쳐서 다시 녹음해야 한다. 운반대에서 젤리를 「고체」로 정한 것은 교사 확인 필요. `check-s06-sand.mjs` 1024×768 모래 단계 대기 실패(미조사).

# 인계 · 2026-12-11 (발명 제작소 → 공기 물대포)
사용자 요청 「발명 제작소가 앞 활동과 겹쳐 지루하다, 완전히 새 것으로」, 사용자 선택 「공기 물대포」. 설계·판정 기록 `docs/WATER-CANNON-20261211.md`.
- S09 `CannonBuild`(`src/components/WaterCannon.tsx`): 통(종이 상자·그물 주머니·플라스틱 병) → 마개(나무·휴지 뭉치·고무) 후보를 받침대·병 입구에 끌어 놓고 써 본 뒤, 펌프 세 번 + 집게 풀기로 쏜다. 틀린 후보도 써 보며 감점 없음. S10 `CannonUse`: 노즐 겨누기(끌기·누르기)·펌프 횟수·물 빼기로 화분(낮게)·창문(높게)·렌즈(공기만) 세 가지 일.
- 도메인: `checkpoints.cannonStep`(0~3)·`cannonJobs`, 액션 `cannon`·`cannonShot`, `shotOutcome`·`cannonDone`. 옛 보관함 설계·시험 함수·액션과 S03 곁길(QuickRecord·「설계로 돌아가기」)은 지움. 옛 기록은 storage가 S09 완료→조립 끝, S10 완료→세 가지 일 끝으로 읽는다. `design`·`testResults`는 옛 기록 호환과 E05 묶음용으로만 남김.
- 문제: S09-d(고체·액체·기체 나누기)·S09-e(공기가 새는 마개)·S10-d(자전거 바퀴)·S10-e(물이 나가는 차례) 새로 넣고 S09-a·c·S10-a·c 퇴역. 예상·개념 문장·힌트·E05 이름 「물대포 제작 기록」·인증서·엔딩 그림·방울이 인트로·토리 의뢰 문구 교체.
- 그림: `public/assets/generated/cannon/` 13장 + `quest-5`·`card-5-invention`(gpt-imagegen, 원본 `references/generated/cannon-20261211/`은 Git 제외).
- 음성 24줄 새 녹음(ElevenLabs eleven_v4, flow `Yf2ofwTWT53HojUaLcsm`, 모루 Klamon·토리 Aria·방울이 Jisun, -17 LUFS 근처). 받아쓰기 대조로 2줄 다시 생성: `moru-hint-75`는 두 번 다 「막의 옆으로」로 받아써져 두 번째 것을 씀, `tori-mission-1`은 「쏴 봐요」가 계속 「써 봐요」로 들려 글을 「쏘아 봐요」로 바꿔 세 번째에 맞음. 옛 `moru-concept-S09-3b.mp3`는 지우지 않고 `docs/VOICE-FILL-20261118.json` unusedOldFiles에 적음.
- 개념 영상 S09·S10을 물대포 장면으로 새로 만듦(`films/concept-clips/films.mjs`, 게임 그림 6장 복사) → 자막 다시 입힘(셋째 자막은 `x: 24`로 옮겨 토리가 보이게). 자막 없는 원본 `_scratch/caption-motion-20261118/concepts/09/src/S09·S10.*`(전 것 `.before-20261211`).
- 확인: 커밋만 꺼낸 복사본에서 타입 검사·테스트 155개·빌드 통과. 소리 끈 헤드리스 크롬 `tools/check-water-cannon.mjs` 1280×800·1024×768 터치·915×412 터치·동작 줄이기 모두 PASS(작은 조작 0, 오류 0).
남은 것: 과학 문장 「공기가 자리를 차지해 물을 밀어내요」 수준은 교사 확인 필요. `tools/check-final-review.mjs`의 S09·S10 흐름과 newDesign 회귀 부분, 옛 python 점검 도구(`check-student-flow.py` 등)는 옛 보관함 화면 기준이라 낡음(다른 세션이 그 파일을 고치는 중이라 손대지 않음). `Activity`의 `back` prop은 이제 쓰는 곳이 없다. `docs/PRD.md` 65번 줄 「배출구」, S04·단단이 의뢰의 「보관함」 문구, 악당 invention 대사는 범위 밖이라 둠.

# 인계 · 2026-12-11 (개념 영상 S01~S08 운영 흐름 맞춤)
공통 지침 `_shared/CONCEPT-FILM-STAGE-FIT-20261211.md`. 판정 표·바꾼 장면·확인 결과는 `docs/reviews/CONCEPT-FIT-20261211.md`. S01(부품 이름 덮개·우산살·손잡이와 번호)·S02(점선 우산 + 재료 카드 끼우기)·S03(셋째 장면 빛·물 시험 재료)·S06(넓은/길쭉한 용기 + 모래 고체 장면)·S08(손펌프·공기주머니 장면)을 고쳤고, S04·S05·S07은 맞아서 그대로, S09·S10은 다른 세션 범위라 손대지 않았다.
- 바뀐 대사 5줄은 모루(Klamon, eleven_v4)로 새로 녹음(`moru-concept-S01-1b·S01-2b·S02-1b·S06-sand·S08-pouch`), 빠진 옛 파일 5개는 지우지 않고 `docs/VOICE-FILL-20261118.json` unusedOldFiles에 적음. 자막은 `docs/concept-captions-20261118/S0x.json` → `burn.py`로 다시 입힘(자막 없는 원본 `_scratch/caption-motion-20261118/concepts/09/src/`, 옛 원본은 `*.before-20261211.*`).
- 영상에 새로 넣은 그림은 게임 그림 복사본(`films/concept-clips/assets/img/card-*·sand-*·air-p*.webp`). 새 생성 이미지 0.
- 확인: 커밋만 꺼낸 복사본에서 타입 검사·테스트 155개·빌드 통과. 소리 끈 헤드리스 크롬으로 로컬·운영 둘 다 다섯 편 readyState 4·15초·자막·목소리 순서·영상 해시 일치, 오류 0.
배포: 2026-12-11 `d1eea9f`, Workers `materials-discovery-lab` 버전 0c555be9-9f96-4bc3-acb8-e11706fe94a8(`KEEP_DOCS=1 deploy.sh 09 "9 things" worker-cfg materials-discovery-lab`). 영상 15개·index·주 번들 MATCH, Range 206.
남은 것: `docs/TEACHER-REVIEW-20261121.md`(다른 세션이 미커밋으로 고치는 중)에 옛 개념 대사 문장이 남아 있다. `src/domain/concepts.ts`의 S09·S10 변경은 다른 세션 것이라 커밋하지 않았다.

# 인계 · 2026-12-11 (좌측 상단 지도 버튼)
공통 지침 `_shared/NAV-BUTTONS-20261211.md`. `src/App.tsx` 공통 헤더(`.topbar`)의 홈·이전 뒤에 지도 아이콘 버튼(`aria-label="공방 지도"`, 기존 `Icon name="map"`) 하나를 더했다. 시작 화면엔 헤더 버튼이 없고, 지도 화면(world)엔 지도 버튼을 그리지 않는다. 동작은 설정 창 「공방 지도 보기」와 같은 `navigate('world')`.
- 확인: 테스트 155개·빌드 통과(HEAD+패치 임시 worktree). 소리 끈 헤드리스 크롬 1280×720·1024×768·844×390에서 지도·S01·S10 보고 화면 버튼 순서·겹침 없음, 지도→#world, 이전→S01, 홈→시작 화면.
배포: 2026-12-11 `3f95ea9`, Workers `materials-discovery-lab` 버전 ae0e5431-d872-4835-a832-907746cb834b(`KEEP_DOCS=1 deploy.sh 09nav "9 things" worker-cfg materials-discovery-lab`, `cfg/09nav.json`은 `cfg/09.json` 복사본). cmp(index 청크·index)·sw.js MATCH, 운영 1280×720에서 같은 확인 통과.

# 인계 · 2026-12-09 (S06·S08 주문 제작과 S08 차례 놓기를 화면에서 직접 만지게)
사용자 요청("S06 운반대가 앞 활동과 겹치고 이상하다 → 젤리처럼 헷갈리는 물질을 실험으로 이해하고 해결", "S08 연결관·관 끝을 클릭으로 고르지 말고 화면에서 조작").
- **S06 「흘리지 않는 운반대」**: 새 화면 `src/components/CarryMission.tsx`(+`carry-mission.css`), `Activities.tsx`가 S06만 이 화면으로 보냄. ① 옮겨 보기: 둥근 그릇의 젤리·꿀·스펀지를 눌러(또는 끌어) 네모 그릇에 옮겨 모양을 본다 → ② 싣기: 셋을 받침 위나 하나뿐인 컵 속에 끌어 놓는다(탭→「…에 놓기」, 키보드 가능) → 운반 시험 → 전달. 꿀을 받침에 놓으면 앞으로 흘러내린다. 판정·저장은 그대로 `makerOrders`/`evaluateOrder`/`deliver`(슬롯 jelly·honey·sponge, 값 flat·cup). 예전 전달 기록 `{tray:'solid',cup:'closed'}`은 `storage.ts`가 새 기록으로 읽는다(테스트 있음).
  - 젤리는 「고체」라고 단정하지 않는다(초등학생·교사 인식 조사에서 고체/액체로 갈림). 화면 말은 ‘말랑하지만 모양 그대로’, 시험 조건 창과 교사용 문서에 설명.
  - 3번 공방 주민 부탁 음성(「흘리지 않는 운반대를 만들어 줘!」)은 그대로 맞는다. 새 문장에는 음성이 없다.
  - `MakerMission.tsx`와 `maker-mission.css`의 옛 S06 운반대 그림·규칙은 지웠다.
- **S08 「공기로 돌리는 바람개비」**: `MakerMission.tsx`의 `PinwheelRig`. 관 A·B를 끌어 펌프 옆에 끼우고(탭·Enter 가능), 바람 나오는 곳을 끌어 돌리고, 그림 속 펌프를 눌러 시험한다. 오른쪽 고르기 패널·「공기 보내기 시험」 단추는 S08에서 없앰. 실패는 그림에 「✗ 막혔어요」「✗ 빗나갔어요」. 부품 id(tube: blocked/open, aim: away/fan)는 그대로. 글자: 「연결관」→「관」, 「관 끝」→「바람 나오는 곳」, 「가운데」→「날개 쪽」.
- **S08-a 「공기가 빠져나가면」(차례로 놓기)**: `ChallengePanel.tsx`의 `mode:'sequence'`가 번호 칸 1→2→3 + 섞인 그림 카드(`SEQUENCE_ART`, 컴포넌트 안 SVG)로 바뀜(`sequence-board.css`). 기존 `DragBoard`를 그대로 써서 끌기·탭·키보드 모두 됨. 다 채우면 자동 채점, 틀리면 제자리 카드만 남고 나머지는 돌아감. 저장 답(`['open','air','water']`)과 리듀서는 그대로. 3번째 오답 문구는 「첫 번째는 놓아 두었어요」로(음성 없음). 안 쓰게 된 옛 `.sequence-number`·`.mode-sequence` 규칙(`styles.css`·`stage-fit.css`·`flow-polish.css`·`experience.css`)과 `HERO_ART['S08-a']`는 남아 있다(정리 안 함).
- 검사 도구(차례 놓기): `check-final-review.mjs`·`check-flow-clicks.py`·`check-experience.py`·`check-student-flow.py`·`check-student-flow-fit.py`에 sequence 분기(카드 → `[data-drop-slot="0..2"]`) 추가. 확인은 `.tmp/sequence-cards/check.mjs` 57/57.
- 검사 도구: `check-final-review.mjs`·`check-flow-clicks.py`·`check-s06-sand.mjs`의 제작 구간을 새 조작으로, `check-maker.py` 기본 대상은 S02만, 새 `tools/check-s08-maker.mjs`(개발 서버를 안에서 켬). **이번에 `check-final-review.mjs`·`check-flow-clicks.py`·`check-maker.py`는 고치기만 하고 끝까지 돌리지는 않았다.**
- 확인: 타입 검사·테스트 통과. 헤드리스 크롬(소리 끔) 1280×800·1024×768(터치)·915×412에서 S06은 탭/끌기/키보드로 옮겨 보기 → 틀리게 싣기(꿀 흘러내림) → 고쳐 싣기 → 전달 기록 확인(`.tmp/s06-carry/check.mjs`), S08은 막힌 관·빗나간 방향·성공·전달·키보드만·움직임 줄이기·WebGL 끔(`tools/check-s08-maker.mjs`). 실제 태블릿에서는 미확인.

# 인계 · 2026-12-09 (S07 기록 짧게 · 「배출구」를 「구멍」으로)
사용자 요청("애들 글 절대 안 읽어", "배출구라는 표현 다 빼", "초등학생이 이해할 더 쉬운 용어로").
- S07: 관찰 기록을 두 문장으로(「휴지가 안 젖었어요. 물이 컵 위까지 못 올라왔어요.」), 기록 뒤 제목 「휴지 말고 뭐가 또 있을까?」, 「다시 해 보기」.
- S08: 화면·안내·새 의뢰·예상 문제·마무리 기록의 「배출구」를 모두 「구멍」으로(「컵 위 구멍을 열면?」「구멍 열기」). 사용자의 예시 「물속에서 컵을 살짝 들면?」은 그림이 컵 위 구멍을 여는 동작이라 글자 그대로 쓰지 않음. 「기포」는 기억할 낱말이라 유지.
- 이번만 예외로 음성과 이어진 문장 4개도 바꿈(사용자 명시 지시). 모루 음성 4개를 ElevenLabs(Klamon, eleven_v4, 한 번씩)로 다시 만들어 같은 파일 이름으로 교체: `moru-concept-S08-2`, `moru-concept-S08-summary`, `moru-hint-26`, `moru-hint-29`. 로컬 받아쓰기 대조 4/4 일치, 약 -17.1 LUFS. 기록은 `docs/VOICE-FILL-20261118.json`.
- S08 개념 영상: 그림 속 딱지 「배출구 열기」→「구멍 열기」(`films/concept-clips/films.mjs`)로 다시 렌더(`npm run concepts:render -- S08`)한 뒤 자막을 다시 입힘(`docs/concept-captions-20261118/S08.json` → `burn.py`). 자막 없는 새 원본은 `_scratch/caption-motion-20261118/concepts/09/src/S08.*`(전 것은 `S08.before-20261209.*`). **주의: `concepts:render`는 자막 없는 판으로 덮어쓰므로 반드시 burn.py를 이어서 돌리고 manifest의 해시를 갱신한다.**
- 문서: `docs/screen-spec.json`(S08 목표·학습 흐름), `docs/TEACHER-REVIEW-20261121.md`(S07·S08 문장).
- 확인: 타입 검사·테스트 358개 통과. 헤드리스 크롬(소리 끔) 1280×800·1024×768에서 S07 예상→넣기→기록, S08 구멍 열기→까닭 고르기→비교 완료까지 오류 없음(`.tmp/copy-check/check.mjs`). 음성은 받아쓰기로만 확인(사람 귀로는 미확인).

# 인계 · 2026-12-09 (개념 영상 바로 건너뛰기)
사용자 요청으로 S01~S10 개념 영상의 「첫 장면을 보고 넘어가요」 5초 잠금을 없앰(`src/components/ConceptVideo.tsx`, 공용 컴포넌트 한 곳). 영상이 열리면 바로 「건너뛰고 다음 활동으로 / 복구 보상 받기」를 누를 수 있다. 다 보면 전처럼 「건너뛰고」가 빠진다.
- 2026-11-17 흐름 검토에서 "개념 영상을 바로 건너뛰고 넘김"을 지적해 넣었던 잠금이다. 이번 요청이 그 결정을 대신한다.
- 확인: 타입 검사·테스트 358개·빌드 통과. 헤드리스 크롬(소리 끔) 1280×800에서 S01·S02·S04·S05·S07·S08은 영상 0.2초 안에 단추가 열려 있고 누르면 다음 활동/보상 창으로 넘어감(`.tmp/concept-skip/check.mjs`). S03·S06·S09·S10은 완료 단추까지 가는 조작을 자동으로 못 해 화면에서 직접 누르지는 못함(같은 컴포넌트).

# 인계 · 2026-12-07 (태블릿 터치로 전 단계 다듬기)
새 기능 없이 있는 조작을 손가락 기준으로 다듬음. 1280×800·1024×768 터치 에뮬레이션(실제 touch 이벤트)으로 S01~S10·지도·마무리를 직접 해 보고 고친 것만 적는다.
- 공통: 재료·카드 끌기는 끄는 동안 커진 자리 그대로 판정(`DragBoard` 끝 판정 순서), 의뢰 4지선다 섞기 치우침 수정·오답 직후 0.45초 재입력 막기(`ChallengePanel`), 만들기 미션은 고른 재료를 그림 어디에 눌러도 끼워짐·끈 뒤 첫 탭이 먹히지 않던 것 수정(`MakerMission`).
- 지도: 악당을 누르면 걸어가서 도착 즉시 한 번 공격.
- S01·S02: 돋보기는 부품 90px 안에서만 관찰 기록, 재료 카드 순서 나무·천·금속, 공책의 「→ 금속?」은 지금 틀린 부품에만.
- S03(3D 길): 도움말을 보기 위로, 틀린 보기에 ✗·↻, 당기기는 손을 뗄 때 문제 열림, 「점프」만 눌러도 옆 발판으로. S04: 성질은 맞고 재료만 틀리면 성질 보기를 틀렸다고 칠하지 않음. S05: 끄는 동안 놓일 그릇 윤곽 표시.
- S06: 붓는 컵을 꾹 누르면 기울어 따라짐(기존 버튼 유지). S07: 컵을 짧게 끌어도 내려감. S08: 마개가 보이고 물방울·물 차오름이 길게, 이유 질문은 1.5초 뒤.
- S09: 재료 카드를 그림 속 보관함(번호 둘레 포함)에 놓아도 됨(`ObjectViewport dropTargets`), 빈 칸을 먼저 안내하고 마지막 칸을 채웠을 때 기록 빠진 부품을 보여 줌. 예상 문제 S04·S10 보기 순서 바꿈(맞는 보기가 늘 첫째이던 것).
- 음성과 이어진 문자열(`voiceLines.ts` 키)·음성 파일·바람개비 모델은 그대로.
검증: typecheck·테스트 153개·빌드 통과. 자동 한 바퀴(시작→인증서) 맞는 길·틀리는 길 × 1280×800·1024×768 문제 0(`_claude_tmp/polish-20261207/kit/walk.mjs`), `tools/check-run-stage.mjs`는 12-01에 생긴 예상 고르기 화면을 몰라 첫 단계에서 멈춤(이번 변경 전부터, 고치지 않음. 당기기 문제가 손을 뗀 뒤 열리게 바뀐 것도 반영 필요).
배포: 2026-12-08 `45fec56`, Workers `materials-discovery-lab` 버전 53cd362e-2b2b-42a4-9641-30502fe284bf, cmp(Activities 청크·CSS·index)·sw.js MATCH, 운영에서 S09 그림 위 놓기·안내 순서·S10 보기 순서 터치 확인.
남긴 것(고치지 않음): 칸 밖에 놓았을 때 안내가 화면에 안 보임(읽어 주기 전용), 의뢰 오답 뒤 보기가 위로 밀림, 인증서 「다시 설계하기」 확인창 없음, S06 모래 구간 10초 보기만, S10 몸체 걸림 문구가 젖음·모양을 구분하지 않음(음성 연결 문자열).

# 인계 · 2026-12-02 (세부 활동 남은 것 마무리)
`docs/ACTIVITY-POLISH-20261201.md` 8절. 우산 부품 이름 덮개·우산살로 통일, S07 두 번째 힌트·표시 단추, 3D 길 「물방울」, 단단이 의뢰 「보관함」, 음성 5줄 같은 목소리로 다시 녹음(`*-v2.mp3`, `VOICE-FILL-20261118.json`). S03 도구 그림 4개. 지도 메달이 마우스를 올리면 밀려나던 버그(`map-play.css`)와 다음 메달이 위 메뉴 밑에 깔리던 것(`WorldCanvas.tsx` 카메라) 고침. `tools/check-*.py` 기대값 갱신.
배포: 2026-12-02 `889e11b`, Workers 버전 3c6004b7-89f8-456e-8d0a-f80ff5bb513d, cmp MATCH.

# 인계 · 2026-12-01 (세부 활동 고도화)
지침 `_shared/ACTIVITY-POLISH-2NDSEM-20261201.md` 09번 줄. 점검표·고친 것·검증·남은 것은 `docs/ACTIVITY-POLISH-20261201.md`. 의뢰 22문항 단계별 도움(`helpFor`), S07 예상→본 것 기록, S09↔S03·S10↔S09 되돌아가기(`missingDesignEvidence`), 틀린 선택 ✓ 제거, 답이 적힌 글 정리, 그림 12조각(GPT 이미지)·효과음 4개(CC0). 음성 대사·3D·지도는 손대지 않음.
배포: 2026-12-01 `e4b677c`, Workers 버전 9941e728-bf6a-4167-825d-47b297ce80ac, cmp MATCH. 뒤이어 다른 세션이 `e11d839`(버전 102a59af…)로 다시 배포했고 이 변경이 그대로 들어 있음(2026-12-02 대조).

# 인계 · 2026-11-22 (첫 화면 우당탕 양식)
- 첫 화면(a4f01b4): 그림 + 가운데 위 로고 + 아래 가운데 「시작하기/새로 시작」·「이어 하기」. 부제·큰 문구·설명·홈/이전 버튼 뺌. 「새로 시작」은 확인창(`restart`) 뒤 기록 지우고 인트로 → S01, 「이어 하기」는 기록 없으면 비활성·있으면 예전 「이어서 실험하기」처럼 저장된 활동으로. 「공방 지도 보기」는 설정 「앱 정보 · 배움과 보상」 바로 위로 옮김.
- 운영: c8c9765 배포본(Version c2357ebd-218b-4c3a-b257-d84716f4bdd1)에 포함, cmp MATCH, 운영 첫 화면·설정 확인(_scratch/start-screen-20261122/after-09*.png).

# 인계 · 2026-11-22 (파이널 영상 한 번)
지침 `_shared/FINALE-ONCE-20261122.md` 09번 줄. 여섯 악당을 다 물리쳐도 지도 피날레(`map-finale.mp4`)가 열리지 않게 `src/game/WorldCanvas.tsx` `requiredFoes` 6 → 0. 마무리 영상(`story/outro.mp4`)은 기존대로 코어 복구 뒤 인증서에서 한 번, 다시 보기는 `coreComplete` 기준 그대로. 성취 카드는 공방(코어 포함)을 마칠 때 받으므로 악당 격퇴에는 새 카드가 없다.
검증: typecheck·테스트 176개·빌드 통과. 헤드리스 `.tmp/finale-once-20261122/finale.mjs` 로컬 시나리오 1·2·3(영상 0·1·합계 1회)·운영 1·2 통과.
배포: 2026-11-22 Workers `materials-discovery-lab` 버전 3c12eb2e-974c-4004-9168-bf45640303d3(커밋 9e6ed8f, `KEEP_DOCS=1 deploy.sh 09 "9 things" worker-cfg materials-discovery-lab`, `cfg/09.json`). `cmp.sh` WorldCanvas 청크·index MATCH, sw.js 일치, outro.mp4 Range 206.

# 인계 · 2026-11-20 (제작·저작권 표기)
지침 `_shared/CREDIT-LINE-20261120.md` 09번 줄. 시작 화면(`route==='home'`, `src/App.tsx` `.home-hero` 안 `.home-credit`) 우측 하단에 「기획·제작: 옐샘 & ⓒ 아이스크림미디어」 한 줄. 스타일은 `src/experience.css` `.home-hero .home-credit`: 오른쪽 22px·아래 12px(+safe-area), `clamp(10px,.9vw,13px)`·700, 반투명 바탕 `#0b241ab3`, `pointer-events:none`. 시작 화면에서만 그려진다. 설정 창의 제작 줄·저작권 줄은 `bb2bf68`에서 같은 문구로 바뀌어 있다.
검증: 테스트 163개·typecheck·빌드 통과. 헤드리스 `.tmp/credit-line-20261120/check.mjs` 로컬 38/38·운영 39/39(1280×800 11.52px, 1024×768·844×390 10px, 1920×1080 13px, 뷰포트 안·조작 요소 겹침 0, 글자 자리 대비 최소 6.08, 「이어서 실험하기」 상태 같은 자리, S01·지도에서는 없음, 콘솔 오류 0).
배포: 2026-11-20 Workers `materials-discovery-lab` 버전 87d0dd90-9e7d-4f04-b81a-56a54fa20c96(커밋 0f6bc82, `KEEP_DOCS=1 deploy.sh 09 "9 things" worker-cfg materials-discovery-lab`). `cmp.sh` CSS·메인 스크립트·index MATCH, sw.js 해시 같음, 개념 영상 Range 206.

# 인계 · 2026-11-20 (소리 3차 남은 것)
- 이야기 창 문구: 목소리가 꺼져 있으면 「설정에서 목소리를 켜면 안내 음성을 들을 수 있어요.」, 전체 음소거(목소리는 켜짐)면 「위의 소리 버튼으로 소리를 켜면 …」(`NpcVoice` `offNote`). 앱에 같은 문구는 이것 하나뿐이었다.
- 악당 말풍선(`src/map-encounters.js` `speaking`, `lineVoice.lineSpeaking`): 자기 음성이 읽히는 동안 말풍선을 음성 끝 +0.2초(보인 뒤 최대 6초)까지 남긴다. 카드를 기다리며 지도가 멈춘 동안에도 유지. 타격·포즈·퇴장 시각, 카드는 퇴장 대사 뒤·파이널은 카드 뒤 그대로. 음성이 없거나 목소리 꺼짐이면 전과 같음(카드가 0.76초에 뜰 때 숨김).
- 파이널 곡(`<audio>`) 줄임·복귀를 0.2초에 걸쳐 바꾼다(`setMusicVolume`).
- 목소리·개념 영상 중 UI 소리(클릭·정답·오답·놓기·힌트·도구)는 막지 않고 ×0.4(기본 0.16)로 낸다. 카드·열림 소리는 전처럼 기다리고, 전투 소리는 그대로.
검증: 테스트 163개·typecheck·빌드 통과. 헤드리스 `verify4.mjs` 20/20(퇴장 말풍선 4.6초, 음성 끝→숨김 200~227ms, 카드 그 뒤; 파이널 곡 0.288↔0.072 전환 약 0.19초, 중간값 0.084·0.102·0.12·0.139…; 대사 중 클릭 0.16), `verify3.mjs` 44/44, `regress.mjs` 60/60. 스크린숏 `.tmp/audio-fix3-20261120/shots/story-voiceoff-*`, `bubble-exit-*`.
배포: 2026-11-20 Workers `materials-discovery-lab` 버전 b9e63b9d-5e2d-417f-a838-a6c8743e21a2(커밋 d25aefd). `cmp.sh` 메인 스크립트·sw.js·index MATCH, 개념 영상 Range 206, 운영 헤드리스 13/13(문구·대사 중 클릭 0.16·파이널 곡 0.2초 전환).

# 인계 · 2026-11-20 (소리 3차 수정)
목표: `_shared/AUDIO-FIX3-BRIEF-20261120.md` 1장 공통 기준 + 09번 줄 — 설정의 효과음 크기·목소리 스위치, 목소리를 효과음에서 분리, 첫 입력 전 재생 거부.
완료:
- 설정(`src/components/SettingsDialog.tsx`): 배경 음악 | 배경 음악 크기 / 효과음 | 효과음 크기 / 목소리 | 움직임 줄이기. 효과음 크기는 0~100%(5% 단위)이고 100% = 저장값 `sfx` 0.4(3차 전 켜짐 크기 그대로, 0%·꺼짐 = 0). 효과음 스위치를 켜면 100%로 돌아온다(배경 음악 스위치와 같은 방식).
- 목소리(`settings.voice`, `src/domain/model.ts` `voiceOff`): 캐릭터 대사·길 안내·악당 말풍선·개념 자막·이야기·엔딩 음성. 효과음 스위치와 따로 논다. 끄면 읽던 음성이 바로 멈추고 줄임 이름표가 빠진다(배경음 원래 크기). 글·말풍선·자막은 그대로, 카드·말풍선은 「음성 없음」 시간으로 돈다.
- 저장 호환(`src/services/storage.ts`): `voice`가 없는 예전 저장은 그때의 효과음 값을 따른다(`sfx>0` → 켜짐, 0 → 꺼짐). 새 학생 기본값은 모두 켜짐.
- 헤더 소리 버튼: 세 갈래 중 하나라도 들리면 「소리 끄기」(전체 음소거, 각 값은 보존), 모두 꺼져 있으면 「소리 켜기」(꺼 둔 갈래가 전부면 기본 크기로 켬). 지침 표에는 헤더 소리 버튼이 없다고 적혀 있었지만 실제로 있어서 1-1 기준대로 맞췄다.
- 첫 입력 전(`src/services/lineVoice.ts`): 새로고침 직후 지도에 서면 악당 도발 대사가 입력 전에 재생을 시도했다(실제 브라우저에서는 거부됨). 이제 첫 탭·키 전에는 시도하지 않고 마지막으로 요청된 줄을 첫 입력 직후 한 번 읽는다(그 입력이 다른 줄을 시작하거나 화면을 떠나면 생략).
- 개념 영상(1-2): 10편 모두 소리 트랙이 없고 항상 `muted`라 해당 없음.
검증: 테스트 21파일 162개, typecheck·빌드 통과. 헤드리스(`.tmp/audio-fix3-20261120/verify3.mjs` 44/44, 1·2차 회귀 `regress.mjs` 52/52). 설정 스크린숏 `.tmp/audio-fix3-20261120/shots/`.
배포: 2026-11-20 Workers `materials-discovery-lab` 버전 20ccd397-a81e-4859-9e88-cac9a1618fa8(커밋 bba7876, `KEEP_DOCS=1 deploy.sh 09 "9 things" worker-cfg materials-discovery-lab`). `cmp.sh` 메인 스크립트·sw.js·index MATCH, 개념 영상 Range 206. 운영 헤드리스 28/28(스위치·저장 호환·첫 입력).

# 인계 · 2026-11-19 (소리 2차 수정)
목표: `_shared/AUDIO-FIX2-BRIEF-20261119.md` 09번 줄 — 지도·시험 길 발자국, 공방 열림 소리, 목소리 겹침, 효과음 갈래. 음량 기본값은 바꾸지 않았다(배경음 0.288, 목소리 0.8, 효과음 0.4).
완료:
- 효과음 갈래(`src/services/audio.ts`): 전에는 새 효과음이 앞 효과음을 모두 끊었다. 이제 전투·보상(`map-*`, `card-*`, `open-*`)은 겹쳐 나고(최대 4개, 다섯 번째가 오면 가장 오래된 것이 비킨다) UI 소리나 발자국에 끊기지 않는다. UI 소리(선택·놓기·정답·오답·힌트·도구)는 하나씩이고 UI 소리끼리만 바꾼다. 목소리가 시작될 때(지도 전투음만 남김)·지도 파이널 창·음소거·탭 숨김의 정리는 그대로다.
- 발자국(`playMove`): `step-1.mp3`·`step-2.mp3`를 번갈아, 재생 속도 0.94~1.06, 0.3초 간격. Web Audio로 재생해서(아이패드처럼 `<audio>` 크기가 고정인 기기에서도 크기가 맞다) 크기는 효과음 크기 × 0.4 = 0.16, 목소리 중 0.08. 다른 소리를 끊지 않고 끊기지도 않는다(음소거·효과음 0·탭 숨김·지도 파이널 창에서는 안 난다). 지도(`src/game/WorldCanvas.tsx`)는 연구원 위치가 실제로 바뀐 프레임에서만(방향키·방향판·눌러서 걷기 모두, 길 끝에 막히면 안 남), 시험 길 S03(`src/game/run-stage/engine.ts` `onMove`)은 걷는 자세일 때만 난다. 시험 길 점프에 `jump.mp3`(0.2)를 넣었다. 부딪힘은 원래 `retry` 소리가 있어 그대로 두었다.
- 공방 열림(`playOpen`): 활동을 마치고 지도로 돌아와 공방이 복구되어 보이는 순간(복구 연출 시작 0.25초 뒤) `open-door.mp3` → 0.12초 뒤 `open-shine.mp3`. App의 `reveal`은 새 연구 기록을 받은 완료 한 번에만 서므로 새로고침·재방문 때는 다시 나지 않는다(저장 값 추가 없음). 움직임 줄이기에서도 난다. 교사용 시연은 처음부터 전부 열려 있어 따로 나는 소리가 없고, 시연 중 한 활동을 마쳐 복구 연출이 나올 때만 같은 소리가 난다.
- 목소리 차례(`voiceTurn`): 목소리 플레이어 넷(lineVoice·NpcDialogue·NpcVoice·엔딩 대사)이 시작할 때 서로를 멈춘다. 문 앞에서 악당 대사나 모루 길 안내가 나오는 중에 「의뢰 이야기 보기」를 열면 전에는 두 목소리가 겹쳤다.
- 음원 5개는 `_shared/sfx-library-20261117`의 CC0 파일(출처는 `public/assets/CREDITS.md` 「발자국·공방 복구 소리 · 2026-11-19」). 빌드 때 오프라인 사전 저장 목록에 자동으로 들어간다(403개).
검증: 테스트 21파일 155개 통과(새 `tests/audio-lanes.test.ts` 4개), typecheck·빌드 통과. 헤드리스 Chrome(`.tmp/audio-fix2-20261119/verify.mjs`, 로컬 빌드)로 재생 호출을 기록했다. 발자국 간격 283~317ms·두 파일 번갈아·크기 0.16, 멈추면 그침, 길 끝에 막히면 키를 눌러도 안 남, 눌러서 걷기 도착 뒤 그침, 길 안내 대사 중 0.08(대사는 계속), 소리 끄기·효과음 0에서 없음. 걷는 중 공격의 휘두름·1타와 부품 끼우기(UI) 중 2타가 pause 없이 ended. 대화창 음성 play 1~2ms 뒤 악당 대사 pause. 열림 소리는 보상 대사가 멈추고 0.7초 뒤 한 번(딸깍 → +120ms 종), 새로고침·재방문 0회. 1차 항목 25개(배경음 줄임·카드 차례·지도 파이널 곡·엔딩 대사)도 그대로 통과. 귀로 들은 확인은 아니다.
배포: 2026-11-19 Cloudflare Workers `materials-discovery-lab` 버전 e1d747e2-6154-4007-9aa6-150b9e8e6cd5(커밋 58b90b5, `KEEP_DOCS=1 deploy.sh 09 "9 things" worker-cfg materials-discovery-lab` — 영상 Range 워커가 들어 있는 `cfg/09.json`). 운영 주소에서 index·sw.js·메인 스크립트·WorldCanvas·engine·FinalPanels·Activities·새 음원 5개의 SHA-256이 빌드와 같았고(배포 직후 몇 초는 예전 응답이 섞였다가 다시 받으니 일치), 개념 영상·지도 파이널 영상의 Range 요청은 206. 헤드리스 39항목 통과·콘솔 오류 0(발자국 간격 284~317ms·0.16·대사 중 0.08, 열림 소리 한 번·새로고침과 재방문 0회, 걷는 중·UI 소리 중 타격음 끝까지, 대화창 음성 2ms 뒤 악당 대사 멈춤, 시험 길 발자국·점프, 지도 파이널 곡 전환).
추가(같은 날, 조율 세션 요청 — 위 「남은 것」 네 가지):
- 축하 순서: 6장 완성 징글이 나는 동안은 `rewardCardDue()`가 계속 참이라(`soundPlaying('card-complete')`) 「멋져요!」를 일찍 눌러도 지도 파이널 창과 파이널 곡은 징글이 끝난 뒤에 열린다. 완성 축하가 나온 뒤에는 승리 징글(`map-victory`)을 내지 않는다(`rewardSetCelebrated`). 이 앱은 여섯 악당 모두 카드를 주므로 카드 없는 파이널 경로는 없다. 「카드 차례가 파이널보다 먼저」는 그대로다.
- 파이널 곡이 끝난 뒤: 엔딩·인증서 화면과 지도 파이널 창에서 `finale.mp3`(76초)가 끝나면 메인테마를 평소의 ×0.45(0.288 → 0.13)로 잇는다. 창을 닫거나 화면을 떠나면 평소 크기. 다시 들어오면 파이널 곡이 처음부터 나온다.
- 악당 대사와 모루 길 안내(`playTurnLine`): 악당 대사는 길 안내가 나오는 중이면 끝날 때까지 기다렸다 내고 2초가 넘으면 건너뛴다(말풍선 글은 그대로). 길 안내는 악당 대사가 끝난 뒤에 시작하고 2초가 넘으면 그때 시작한다. 길 안내 말풍선을 닫아도 악당 대사는 끊기지 않는다(`stopLine('guide')`).
- 활동 완료 소리: `finish()`의 `success`만 「지키는 소리」로 표시해(`clickSound(true,true)`) 바로 열리는 개념 영상과 첫 자막 음성이 끊지 않는다. 다음 UI 소리는 전처럼 이 소리를 바꾼다.
검증(추가): 테스트 21파일 158개, typecheck·빌드 통과. 헤드리스 로컬: 완성 징글 0.8초에 닫아도 징글이 끝까지(2.5초) 난 뒤 20ms에 파이널 곡·`map-victory` 0회, 길 안내 1.1초 남았을 때 공격 → 안내 끝 58ms 뒤 악당 대사, 4.3초 남았을 때 → 악당 대사 없음, 악당 대사 1.2초 남았을 때 길 안내 → 43ms 뒤 시작, `success` 0.67초 끝까지.
배포(추가): 2026-11-20 Workers `materials-discovery-lab` 버전 fdf6bc4e-ea52-4a85-8c05-7547fbdd7d42(커밋 a4b0bc9 — c63f794에 「파이널 곡 중 메인테마 파일 미리 받기」 한 줄을 더한 것. 인증서에서 바로 연 화면은 곡이 끝난 뒤 메인테마 파일을 받느라 잠깐 비던 것을 운영 확인에서 찾아 고쳤다). 같은 명령(`cfg/09.json`). 운영 주소에서 index·sw.js·스크립트 5개·CSS·음원의 SHA-256 일치, 영상 Range 206. 운영 헤드리스: 완성 징글 14746→17428ms(끊김 없음) 뒤 17447ms에 파이널 곡·`map-victory` 0회, 지도 파이널 창과 인증서에서 곡이 실제로 끝난(76초) 뒤 메인테마 0.13 → 닫거나 떠나면 0.288, 악당 대사·길 안내 차례 5항목, `success` 0.87초 끝까지, 콘솔 오류 0. 운영의 음원(`/assets/audio/…`)은 Range 응답이 없어(200 전체 응답) 곡 끝으로 건너뛰는 확인은 로컬에서만 했다.
남은 것: 발자국·점프·열림 소리와 파이널 곡 뒤 메인테마(×0.45)의 실제 크기는 사람이 들어 봐야 한다. 악당 대사가 2초 넘게 남았을 때 연 길 안내는 2초 뒤 악당 대사를 끊고 시작한다(지침의 최대 2초). 건너뛴 악당 대사는 글로만 보인다.

# 인계 · 2026-11-19 (소리 1차 수정)
목표: `_shared/AUDIO-FIX-BRIEF-20261119.md` 09번 줄 네 항목. 음량 값은 바꾸지 않았다(배경음 0.288, 목소리 0.8, 대사·영상 중 ×0.25 = 0.072).
완료:
- 지도 파이널 창: `src/map-finale.js`가 창을 열고 닫을 때 `map-finale` 이벤트를 보내고, `src/services/audio.ts`가 받아 열려 있는 동안 `finale.mp3`를 처음부터 틀고 닫으면 메인테마로 돌아간다(영상은 무음 그대로). 창이 열릴 때 효과음을 먼저 끊어서 마지막 카드 소리·승리 징글(`map-victory`)이 곡과 겹치지 않는다. 축하는 카드 완성 징글이 맡는다.
- 성취 카드: 악당 퇴장 대사(3.0~4.7초)가 끝나고 0.36초 뒤에 카드가 열린다(`src/reward-card-set.tsx`, 11번과 같은 방식, 최대 8초 대기). 대사가 없으면(소리 끔) 전처럼 0.76초 뒤. 말풍선이 사라지는 2.75초부터는 기다리는 카드가 악당·파이널을 막아 「카드 차례가 파이널보다 먼저」가 유지된다. 악당이 사라진 뒤에도 카드는 마지막으로 보인 자리에서 날아온다.
- 줄임 이름표: `setMediaQuiet(이름표, 켜기)`로 바꿨다. 이름표는 `line`(lineVoice), `dialogue`(NpcDialogue), `story`(NpcVoice), `ending`(FinalPanels), `clip`(ConceptVideo). 전부 빠져야 배경음이 돌아온다. 개념 영상은 자기 이름표를 들고 있어서 자막 음성이 끝날 때마다 다시 줄이던 호출을 뺐다.
- 엔딩 대사: 탭을 숨기면(visibilitychange·pagehide) 멈춘다.
- 함께 고친 것: 소리·효과음을 끄면 읽고 있던 lineVoice 대사(길 안내·악당 말풍선·개념 자막·힌트)도 바로 멈춘다(`onVoiceOff`). 엔딩 화면에 다시 들어가면 파이널 곡이 중간이 아니라 처음부터 나온다.
검증: 테스트 12파일 81개 통과(새 파일 `tests/audio-ducking.test.ts`·`tests/reward-card-wait.test.ts`), typecheck·빌드 통과. 헤드리스 Chrome(`.tmp/audio-fix-20261119/verify.mjs`, 로컬 빌드) 25항목 중 24 통과·콘솔 오류 0: 첫 키 입력 뒤 메인테마 0.288, 이야기 음성 중 0.072 → 복귀, 퇴장 대사 끝 +402ms에 카드, 카드 소리 4개 재생, 대사 중 소리 끄기, 6번째 악당 → 카드 → 완성 → 파이널 창에서 `finale.mp3` 0.288(메인테마 멈춤, 영상 muted) → 닫으면 메인테마, 엔딩 대사 중 파이널 곡 0.072, 탭 숨김. 나머지 1항목은 점검 스크립트가 무음 파이널 영상을 「재생 중인 소리」로 센 것(스크립트만 고침). 귀로 듣는 확인은 하지 못했고 상태 값으로만 확인했다. `check:layout`은 화면을 바꾸지 않아 돌리지 않았다.
배포: 2026-11-19 Cloudflare Workers `materials-discovery-lab` 버전 d0d427e6-49d2-4875-93bf-f4c0050ff3b2(커밋 78378ec, `KEEP_DOCS=1 deploy.sh 09 "9 things" worker-cfg materials-discovery-lab` — 영상 Range 워커가 들어 있는 `cfg/09.json`). 운영 주소에서 index·sw.js·메인 스크립트·WorldCanvas·FinalPanels·finale.mp3·card-whoosh.mp3의 SHA-256이 빌드와 같았고, 헤드리스 12항목 통과·콘솔 오류 0(첫 입력 뒤 메인테마 0.288, 이야기 음성 중 0.072, 6번째 악당 → 퇴장 대사 끝 → 카드 → 완성 → 파이널 창에서 finale.mp3 0.288 → 닫으면 메인테마). 20:43 배포가 예전 설정(`09e`, 워커 없음)으로 나가 운영에서 영상 Range가 200으로 돌아가 있었는데, 이번 배포로 206이 다시 나온다(`/assets/concepts/S01.mp4`, `/assets/map-encounters/map-finale.mp4`). **이 프로젝트 배포는 `09`(cfg/09.json)로 한다.**
남은 것: 퇴장 대사가 말풍선(2.75초)보다 길어서 악당이 사라진 뒤에도 목소리가 1~2초 이어진다(전부터 그랬다). 파이널 곡은 `<audio>`라 줄어들 때 크기가 한 번에 바뀐다(메인테마는 0.08초 상수로 부드럽게). 길 안내 대사와 대화창 음성이 겹칠 수 있는 문제·발자국·효과음 크기는 2차.

# 인계 · 2026-11-18 (성취 카드)
목표: 지도 악당 격퇴 보상으로 성취 카드 6장(공방 5장 + 중앙 코어 보너스)을 넣는다. 기준 문서는 `_shared/reward-cards/INTEGRATION.md`.
완료:
- 연결(src/reward-card-set.tsx): 카드 설정, 보유 계산(`mapHits`의 3, 새 저장 값 없음), 소리 버튼 앞 6칸(React는 자리만 잡고 공통 모듈이 그림), 세 번째 타격이 저장될 때 한 번만 카드 열기(퇴장 연출 뒤 760ms, 움직임 줄이기 520ms). 날아가는 중인 칸은 도착할 때까지 비워 둔다.
- App.tsx: 헤더 소리 버튼 앞에 칸, `onMapHit`에서 2→3이 되는 순간 카드 획득, 방향판 `blocked`에 inert 확인 추가. 지도(WorldCanvas)와 악당(map-encounters)은 원래 inert를 보고 멈추므로 고치지 않았다. 피날레 영상은 카드(와 6장 완성 축하)를 닫은 다음에 열린다.
- 공통 모듈 reward-cards.js·css·d.ts는 수정 없이 복사. 이 앱의 유리 버튼 스타일이 카드 버튼을 덮지 않게 하는 덮어쓰기와 칸 크기(폭 960px 이하·활동 화면 44px)는 src/reward-card-set.css.
- 소리: services/audio.ts `playSound`에 `card-*` 5종 추가(음소거·효과음 크기·탭 숨김을 그대로 따름). 파일은 공통 CC0 라이브러리에서 복사, 출처는 public/assets/CREDITS.md.
- 그림: public/assets/reward-cards/ 카드 6장(640×960)·썸네일 6장(96×144). GPT 이미지로 생성, `_shared/reward-cards/convert.cjs`로 변환. 빌드 때 오프라인 사전 저장 목록에 들어간다(그림 12·효과음 5).
검증: 테스트 9파일 72개 통과(작업 폴더에서 돌리면 .tmp 안 예전 사본까지 17파일 142개), 빌드 통과. 헤드리스 Chrome으로 빌드본 확인 99항목 통과·콘솔 오류 0: 실제 공격 버튼으로 1·2타(카드 없음) → 3타 → 카드 → 칸, 카드가 열린 동안 방향키·공격키 무시, 새로고침 뒤 칸 유지·재등장 없음, 보관함, 6장 완성 축하 → 닫은 뒤 피날레, 움직임 줄이기, 헤더 9개 해상도(1024×768 포함), 활동 10개·최종 단계·교사용 시연에서 칸이 글자·버튼과 겹치지 않음.
남은 것: 실제 태블릿에서 칸 누르기와 카드 넣기 터치 확인. 카드 그림의 상업 이용 근거(ChatGPT 요금제·이미지 약관) 보관. 2번 카드에서 모루가 구부린 고무 띠가 말굽자석처럼 보일 수 있어 필요하면 그 장만 다시 생성.
배포: 2026-11-18 Cloudflare Workers `materials-discovery-lab` 버전 e03bf7c1-5440-4c9d-bedf-641d9388632c(커밋 7442444, `_scratch/deploy-20261118/deploy.sh`를 `KEEP_DOCS=1 … 09e "9 things" worker-cfg materials-discovery-lab`으로 실행). 운영 주소에서 메인 스크립트·WorldCanvas·CSS·카드 그림·효과음·sw.js의 SHA-256이 빌드와 같았고, 헤드리스로 실제 격퇴 한 번(카드 → 칸 → 새로고침 뒤 유지, 콘솔 오류 0)을 확인했다.

# 인계 · 2026-11-07
목표: 제작 현황 시트 완료작 5개의 지도 이동 방식과 디자인을 참고해 지도 화면 고도화.
완료:
- 오프라인(scripts/prepare-offline.mjs): exFAT의 `._*` 파일이 사전 저장 목록에 들어가던 문제를 막음. 목록 109개 모두 dist에 존재 확인.
- 길(src/domain/worldMap.ts): 그림의 돌길을 다시 따서 노드·문 좌표 교체. 중심선 좌우 18 안에서 자유 이동(walkRoad), 임의 위치 간 경로(routeBetween), 문 판정(doorAt). 테스트 tests/world-map.test.ts 8개.
- 지도(src/game/WorldCanvas.tsx): 누르고 있으면 걷기, 경로 점선, 문 앞 도착 판정, 재마운트 후 위치 유지, 한눈에 보기·손으로 둘러보기 카메라, 어스름·창문 불빛, 복구 직후 빛 이동 연출, 4방향 걷기 프레임·발먼지.
- 화면(src/App.tsx, src/styles.css): 친구 얼굴 간판 이름표·활동 진행 점, 상단 목표 표시, 황금 다음 행동 버튼, 화면 밖 다음 목표 고정 이름표.
- 걷기 그림: Canva 이미지 생성으로 연구원·모루 앞·옆·뒤 4프레임 시트를 만들어(참조: 기존 researcher·companion) references/generated/walk에 보관. scripts/prepare-walk-sprites.mjs로 자르고 왼쪽은 오른쪽을 뒤집음. 32프레임 약 310KiB.
남은 것: 걷기 시트의 상업 이용 근거(Canva 요금제·AI 약관) 보관. 실제 태블릿 터치·전자칠판 시청 거리 실측. 운영 배포는 자동 승인으로 바로 진행한다(2026-11-16 사용자 지시). 운영 주소 https://materials-discovery-lab.yelsam.workers.dev (Cloudflare Workers, wrangler 직접 배포).

# 이전 인계 · 2026-10-30
목표: 참고작 1~4번 기준으로 메인 화면·지도·교사 시연을 납품 직전 수준으로 고도화.
위치: /Volumes/T7 Shield/iscreammedia_sc34/9 things (Windows에선 D:\iscreammedia_sc34\9 things)
완료:
- 메인: 풀블리드 키아트(Higgsfield GPT Image 2.5로 생성, 후보2장 references/generated/title-keyart) + 로고·문구·출발 버튼. 하단 카드 띠 제거.
- 지도(src/game/WorldCanvas.tsx): Scale.NONE+전용 캔버스, 화면 꽉 채움·cover×1.7 확대(세로 화면 ×1.15)·연구원 추적, 손 커서 드래그 이동, 탭하면 길 따라 걷기. DOM 이름표는 렌더 직후 카메라 값으로 배치, 가장자리·하단 버튼 영역은 숨김.
- 교사 시연(src/App.tsx): ◀ ▶·←→로 14단계 넘기기, ‘다음 스테이지’ 버튼. 전체 해금 시 공방5+코어 모두 열림 확인.
- 버그 수정: Phaser 캔버스 풀링 때문에 빨리 지나간 실험 게임이 지도 캔버스 크기를 망가뜨리던 문제(실험 캔버스도 전용 캔버스), 지도 위 DOM 버튼 클릭이 아래 건물 선택으로 새던 문제.
검증: typecheck·test 28개·build 통과. check-experience 4해상도 233상태 가림/넘침/에러 0. check-student-flow 활동10·적용20·보고·인증서·재접속 통과. 브라우저로 1024×768·1280×800·1920×1080·844×390·375×812 확인.
남은 것: 실제 태블릿 터치 드래그 감도·전자칠판 시청 거리 실측. 키아트 상업 이용 근거(Higgsfield 계정·요금제) 보관. Phaser 청크 500KB 경고는 기존 그대로.
메모: 맥에서는 node_modules에 darwin-arm64 rollup/esbuild를 --no-save로 추가함(윈도우로 돌아가면 npm ci). 점검 스크립트용 Playwright는 .tmp/pwvenv(무시 폴더)에 설치. tools/check-experience.py는 화면 밖 이름표를 dispatch_event로 누르게 바꿈.
