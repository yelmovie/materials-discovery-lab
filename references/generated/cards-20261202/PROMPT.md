# S03 실험 도구 그림 원본 (2026-12-02)

- 도구: Codex CLI 기본 이미지 도구(GPT 이미지), 전역 스킬 `gpt-imagegen`, 공통 잠금 `gpt-image`로 한 장. 참고 그림(-i) `references/generated/cards-20261201/fair-drop.png`.
- `node scripts/prepare-picture-cards.mjs cards-20261202`로 투명한 틈을 따라 잘라 `public/assets/generated/cards/tool-flashlight·tool-press·tool-dropper·tool-card.webp`로 냈다.
- 쓰는 곳: S03 기존 방식 무대(`src/game/ExperimentCanvas.tsx`의 `SampleExperiment`)에서 그리던 손전등·누름판·스포이트·뒤쪽 표시 받침을 같은 자리·같은 움직임으로 바꿨다. 별 표시와 빛은 코드가 그린다.

프롬프트: Four separate science lab tools in one horizontal row with wide empty gaps between them, each drawn at a similar size, all seen straight from the side: (1) a small handheld teal flashlight lying horizontally with its round glass lens on the RIGHT end and the switch on top, (2) a pressing tool: a flat rectangular grey-green metal press plate seen from the front with a short round wooden knob handle sticking straight up from its top center, the bottom edge perfectly flat and horizontal, (3) a glass laboratory dropper standing vertically pointing straight down, dark rubber bulb at the top, thin empty glass tip at the bottom, (4) a small upright plain white card standing in a little wooden base block, the card face completely blank and flat facing the viewer. Same soft painted children's storybook game art style as the reference image, clean dark-brown outlines, gentle highlights. Plain fully transparent background, no shadow on the ground, no text, no letters, no labels, no numbers.

내용 확인(직접 열어 봄): 손전등 렌즈가 오른쪽, 누름판 바닥이 평평, 스포이트 끝이 아래, 카드는 빈 면. 투명 배경, 글자 없음.
