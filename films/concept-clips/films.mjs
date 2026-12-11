// 10편 데이터: 소품 그림(SVG/게임 그림), 이름표 위치, 움직임 시간표.
// 시간 규칙(15초): 0~5 관찰하기(질문+실험 준비) / 5~10 비교하기(실험 전·후, 바뀐 곳 이름표) / 10~15 기억하기(결론 한 줄+반응).
// 과학 내용은 src/domain/concepts.ts 의 cues 와 docs/screen-spec.json 의 시료 성질을 그대로 따른다.

const glass = (id, x, y, w, h) => `<path id="${id}" d="M${x} ${y} L${x} ${y + h - 14} Q${x} ${y + h} ${x + 14} ${y + h} L${x + w - 14} ${y + h} Q${x + w} ${y + h} ${x + w} ${y + h - 14} L${x + w} ${y}" fill="#EEF7F4" fill-opacity=".72" stroke="#6E9A92" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
// 물: 아래에서 위로 차오르게 y/height 를 움직인다(시작 높이 h0).
const water = (id, x, y, w, h, h0) => `<rect id="${id}" x="${x + 6}" y="${y + h - h0}" width="${w - 12}" height="${h0}" rx="8" fill="#5CC4D6" fill-opacity=".85"/>`;
const ring = (id, cx, cy, r) => `<circle id="${id}" cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#214D43" stroke-width="5" stroke-dasharray="14 12" opacity="0"/>`;
const floor = (x1, x2, y) => `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#B9CCBF" stroke-width="6" stroke-linecap="round"/>`;
const pic = (id, src, x, y, w, h, extra = '') => `<div class="pic" id="${id}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px${extra}"><img src="assets/img/${src}.webp" alt="" /></div>`;
const presser = (id, x, y) => `<g id="${id}"><rect x="${x}" y="${y}" width="180" height="58" rx="12" fill="#8FA39B" stroke="#214D43" stroke-width="5"/><rect x="${x + 70}" y="${y - 44}" width="40" height="44" fill="#8FA39B" stroke="#214D43" stroke-width="5"/></g>`;
const lamp = (x, y) => `<g><circle cx="${x}" cy="${y}" r="38" fill="#F6D45E" stroke="#214D43" stroke-width="5"/><rect x="${x - 70}" y="${y - 22}" width="40" height="44" rx="8" fill="#8FA39B" stroke="#214D43" stroke-width="5"/></g>`;
const invCup = (id, x, y, w, h, extra = '') => `<g id="${id}">${extra}<path d="M${x} ${y + h} L${x} ${y + 16} Q${x} ${y} ${x + 16} ${y} L${x + w - 16} ${y} Q${x + w} ${y} ${x + w} ${y + 16} L${x + w} ${y + h}" fill="none" stroke="#6E9A92" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>`;

// S02 점선 우산: src/screens/UmbrellaBlueprint.tsx 의 선·색(400x360 판)을 그대로 1.9배로 (230,240)에 놓는다. 부품 이름표만 영상에서 읽히게 조금 키웠다.
const UB_L = 36, UB_R = 364, UB_E = 176, UB_S = (UB_R - UB_L) / 6, ubTips = Array.from({length: 7}, (_, i) => UB_L + i * UB_S);
const ubCanopy = `M${UB_L} ${UB_E}C50 90 130 44 200 44C270 44 350 90 ${UB_R} ${UB_E}` + ubTips.slice(0, 6).reverse().map(x => `Q${x + UB_S / 2} 158 ${x} ${UB_E}`).join('') + 'Z';
const ubRibs = ubTips.filter(x => x !== 200).map(x => `M200 50Q${(x + 200) / 2} 72 ${x} ${UB_E}`).join('');
const ubHandle = 'M200 298V318Q200 346 226 346Q252 346 252 320';
const ubDash = 'stroke="#5C827D" stroke-dasharray="9 7" stroke-linejoin="round" stroke-linecap="round"';
const ubTag = (id, x, y, name) => `<g transform="translate(${x} ${y})" font-size="18"><g id="${id}-todo"><rect x="-58" y="-17" width="116" height="34" rx="17" fill="#FFFEF6" stroke="#5C827D" stroke-width="1.5"/><text text-anchor="middle" dy="6" fill="#214C50">${name} ＋</text></g><g id="${id}-ok" opacity="0"><rect x="-58" y="-17" width="116" height="34" rx="17" fill="#E8F4E2" stroke="#4F8A5F" stroke-width="1.5"/><text text-anchor="middle" dy="6" fill="#1F5A3A">${name} ✓</text></g></g>`;
const blueprint = `<g transform="translate(230 240) scale(1.9)">
   <defs>
    <linearGradient id="ub-cloth" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#4f72c0"/><stop offset="1" stop-color="#233f80"/></linearGradient>
    <radialGradient id="ub-cloth-shine" cx=".35" cy=".25" r=".6"><stop stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <linearGradient id="ub-metal" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#8e9ea4"/><stop offset=".45" stop-color="#f2f6f7"/><stop offset="1" stop-color="#7d8d93"/></linearGradient>
    <linearGradient id="ub-wood" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d4955a"/><stop offset="1" stop-color="#9a5a2a"/></linearGradient>
   </defs>
   <ellipse cx="200" cy="350" rx="120" ry="7" fill="#5d7d68" opacity=".14"/>
   <path id="d-canopy" d="${ubCanopy}" fill="#fff" fill-opacity=".45" stroke-width="3" ${ubDash}/>
   <g id="f-canopy" opacity="0"><path d="${ubCanopy}" fill="url(#ub-cloth)" stroke="#1d335f" stroke-width="3" stroke-linejoin="round"/><path d="${ubCanopy}" fill="url(#ub-cloth-shine)"/></g>
   <path id="d-frame" d="${ubRibs}M200 26V298" fill="none" stroke-width="2.5" ${ubDash}/>
   <g id="f-frame" opacity="0"><path d="${ubRibs}" fill="none" stroke="#c9d4d8" stroke-width="3.5" stroke-linecap="round" opacity=".85"/><path d="M200 26V300" stroke="#55666c" stroke-width="9" stroke-linecap="round"/><path d="M200 26V300" stroke="url(#ub-metal)" stroke-width="6" stroke-linecap="round"/><circle cx="200" cy="24" r="6" fill="url(#ub-metal)" stroke="#55666c" stroke-width="2"/></g>
   <path id="d-handle" d="${ubHandle}" fill="none" stroke-width="4" ${ubDash}/>
   <g id="f-handle" opacity="0"><path d="${ubHandle}" fill="none" stroke="#6e3d1c" stroke-width="19" stroke-linecap="round"/><path d="${ubHandle}" fill="none" stroke="url(#ub-wood)" stroke-width="15" stroke-linecap="round"/><path d="M196 304V318Q196 340 222 341" fill="none" stroke="#f1c08a" stroke-width="3" stroke-linecap="round" opacity=".7"/></g>
   ${ubTag('tg-canopy', 200, 112, '덮개')}${ubTag('tg-frame', 200, 236, '우산살')}${ubTag('tg-handle', 300, 322, '손잡이')}
   <g id="rain">${[[70, 96, -46], [130, 60, -34], [200, 38, 30], [270, 60, 34], [330, 96, 46]].map(([x], i) => `<path id="rd${i}" d="M${x} 0c-5 7-7 11 0 11s5-4 0-11Z" fill="#69bde0" stroke="#3d93bd" stroke-width="1" opacity="0"/>`).join('')}</g>
  </g>`;
// S02 재료 카드: 게임 카드 그림(public/assets/generated/cards/material-*.webp)을 그대로 쓴다. 위에서부터 덮개·우산살·손잡이 높이에 맞춰 천·금속·나무.
const mcard = (id, src, name, y) => `<div id="${id}" style="position:absolute;left:1135px;top:${y - 86}px;width:230px;z-index:4;background:#fff;border:4px solid #214D43;border-radius:18px;padding:10px 10px 4px;text-align:center;box-shadow:0 8px 0 rgba(33,77,67,.12)"><img src="assets/img/${src}.webp" alt="" style="display:block;width:100%;height:96px;object-fit:contain" /><span style="display:block;font-size:44px;line-height:1.2">${name}</span></div>`;

// S08 셋째 장면: src/game/ExperimentCanvas.tsx 공기주머니 판(600x260)의 펌프·관·주머니를 2배로 (170,290)에.
const bagTube = 'M132 198H170Q187 198 187 164V150Q187 135 207 135H236';
const bagScene = `<g id="bag" transform="translate(170 290) scale(2)" opacity="0">
   <defs><clipPath id="pump-rod"><rect x="40" y="0" width="130" height="82"/></clipPath><clipPath id="pump-barrel"><rect x="40" y="80" width="130" height="180"/></clipPath></defs>
   <ellipse cx="335" cy="232" rx="210" ry="10" fill="#758a72" opacity=".1"/>
   <path d="${bagTube}" fill="none" stroke="#648b7c" stroke-width="10" stroke-linecap="round"/>
   <path d="M132 196H170Q185 196 185 164V150Q185 133 207 133H236" fill="none" stroke="#b5d9cc" stroke-width="3" stroke-linecap="round"/>
   <g clip-path="url(#pump-rod)"><image id="rod" href="assets/img/air-pump.webp" x="60" y="22" width="88" height="210" preserveAspectRatio="none"/></g>
   <image href="assets/img/air-pump.webp" x="60" y="22" width="88" height="210" preserveAspectRatio="none" clip-path="url(#pump-barrel)"/>
   ${[0, 1, 2].map(i => `<circle id="pf${i}" cx="132" cy="197" r="${i ? 4 : 5.5}" fill="#effcff" stroke="#5aa9c4" stroke-width="1.5" opacity="0"/>`).join('')}
   <image id="pouch0" href="assets/img/air-pouch-flat.webp" x="225" y="111" width="320" height="48" preserveAspectRatio="none"/>
   <image id="pouch1" href="assets/img/air-pouch-inflated.webp" x="225" y="58" width="320" height="150" preserveAspectRatio="none" opacity="0"/>
   <path id="airflow" d="M179 156v-15q0-14 16-14h15m-7-7 8 7-8 7" fill="none" stroke="#397e6d" stroke-width="3" stroke-linecap="round" opacity="0"/>
  </g>`;

// S09·S10 물대포: 게임(src/components/WaterCannon.tsx)과 같은 병. (x, y) = 병 바닥 왼쪽, 몸통 너비 80×s.
const BOTTLE = 'M26 -166 V-150 Q26 -140 14 -134 Q0 -126 0 -110 V-12 Q0 0 12 0 H68 Q80 0 80 -12 V-110 Q80 -126 66 -134 Q54 -140 54 -150 V-166 Z';
const AIR = [[[34, -136], [46, -129], [30, -122]], [[52, -120], [18, -114], [40, -112]], [[62, -106], [28, -103], [50, -101]]];
const bottle = (k, x, y, s, full) => `<g transform="translate(${x} ${y}) scale(${s})"><defs><clipPath id="${k}-c"><path d="${BOTTLE}"/></clipPath></defs>
   <path d="${BOTTLE}" fill="#eef9ff" opacity=".9"/>
   <g clip-path="url(#${k}-c)"><rect id="${k}-w" x="-4" y="${full ? -96 : 0}" width="88" height="${full ? 100 : 0}" fill="#5CC4D6" fill-opacity=".85"/>
   ${AIR.map((g, i) => `<g id="${k}-a${i}" opacity="0">${g.map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="4.2" fill="#effcff" stroke="#3FA0B6" stroke-width="1.4"/>`).join('')}</g>`).join('')}</g>
   <path d="${BOTTLE}" fill="none" stroke="#214D43" stroke-width="${(5 / s).toFixed(2)}" stroke-linejoin="round"/>
   <path d="M10 -104 V-22" stroke="#fff" stroke-width="${(5 / s).toFixed(2)}" stroke-linecap="round" opacity=".75"/></g>`;
// 손펌프: S08처럼 손잡이(그림 위 28%)만 내려간다. 호스 출구는 그림의 (0.85, 0.85).
const pumpRig = (k, x, y, w, h) => `<defs><clipPath id="${k}-rc"><rect x="${x - 40}" y="${y - 60}" width="${w + 80}" height="${h * .29 + 60}"/></clipPath><clipPath id="${k}-bc"><rect x="${x - 40}" y="${y + h * .28}" width="${w + 80}" height="${h * .75}"/></clipPath></defs>
   <g clip-path="url(#${k}-rc)"><image id="${k}-rod" href="assets/img/air-pump.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/></g>
   <image href="assets/img/air-pump.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" clip-path="url(#${k}-bc)"/>`;
const PUMP = `const pump = (k, t) => { tl.to('#' + k + '-rod', {y: 40, duration: .18, ease: 'power2.in'}, t); tl.to('#' + k + '-rod', {y: 0, duration: .26, ease: 'power2.out'}, t + .2); };`;

export const films = {
 S01: {
  title: '한 물체, 여러 재료', npc: null,
  question: '우산은 한 가지 재료로 만들었을까?',
  conclusion: {words: ['한', '물체,', '여러', '재료'], key: [2, 3]},
  // 2026-12-11 게임 활동 1처럼 번호 1·2·3으로 부품을 짚고, 이름표 맨 위에 게임의 부품 이름(덮개·우산살·손잡이)을 단다.
  props: `${ring('r1', 435, 460, 78)}${ring('r2', 652, 640, 66)}${ring('r3', 752, 866, 70)}`,
  pics: pic('umb', 'umbrella', 260, 250, 700, 700),
  notes: [[1, 493, 402], [2, 700, 592], [3, 802, 816]].map(([n, x, y]) => `<div id="nb${n}" style="position:absolute;left:${x - 30}px;top:${y - 30}px;width:60px;height:60px;box-sizing:border-box;border-radius:50%;background:#214D43;border:5px solid #fff;color:#fff;font-size:34px;line-height:50px;text-align:center;z-index:3">${n}</div>`).join(''),
  labels: [
   {id: 'l1', x: 1150, y: 375, tag: '덮개', main: '천', sub: '펼쳐지고 접혀', to: [435, 460]},
   {id: 'l2', x: 1150, y: 590, tag: '우산살', main: '금속', sub: '단단히 받쳐', to: [652, 640]},
   {id: 'l3', x: 1150, y: 800, tag: '손잡이', main: '나무', sub: '잡기 좋아', to: [752, 866]},
  ],
  anim: `
K.open(.7, 4.4);
K.ring('#r1', 2.3, 5.0); K.ring('#r2', 2.8, 5.0); K.ring('#r3', 3.3, 5.0);
K.show('#nb1', 2.4, .25); K.show('#nb2', 2.9, .25); K.show('#nb3', 3.4, .25);
K.cam(5.0, 1.06, 610, 600);
K.label('l1', 5.6); K.label('l2', 6.8); K.label('l3', 8.0);
K.cam(10.0, 1, 610, 600, .7);
K.close(10.4, 11.0, 12.0);`,
 },
 S02: {
  title: '부품과 재료를 연결해', npc: null,
  question: '어느 부품이 어떤 재료일까?',
  conclusion: {words: ['관찰한', '특징이', '근거야'], key: [2]},
  // 2026-12-11 게임 활동 2를 다시 보여 준다: 점선 우산에 재료 카드를 끼우면 그 부분이 진짜 재료로 채워지고, 관찰한 특징이 이유가 된다.
  props: blueprint,
  notes: mcard('k1', 'card-cloth', '천', 430) + mcard('k2', 'card-metal', '금속', 630) + mcard('k3', 'card-wood', '나무', 830),
  labels: [
   {id: 'w1', x: 1250, y: 430, main: '얇고 부드러워', to: [820, 435]},
   {id: 'w2', x: 1250, y: 630, main: '가늘고 단단해', to: [612, 615]},
   {id: 'w3', x: 1250, y: 760, main: '나뭇결이 보여', to: [612, 812]},
  ],
  anim: `
K.open(.7, 2.5);
K.show('#tg-canopy-todo', 1.2, .25); K.show('#tg-frame-todo', 1.5, .25); K.show('#tg-handle-todo', 1.8, .25);
K.reveal('#k1', 2.9); K.reveal('#k2', 3.25); K.reveal('#k3', 3.6);
// 카드를 고르면 살짝 들리고(게임의 고른 카드), 날아가 그 부분에 끼워진다.
const fit = (k, part, pickAt, dx, dy, w) => {
 tl.to('#' + k, {y: -12, borderColor: '#D99A1E', duration: .25, ease: 'power2.out'}, pickAt);
 tl.to('#d-' + part, {attr: {stroke: '#C98D22'}, duration: .2}, pickAt);
 const t = pickAt + .5;
 tl.to('#' + k, {x: dx, y: dy, scale: .4, duration: .55, ease: 'power2.inOut'}, t);
 tl.to('#' + k, {opacity: 0, duration: .14}, t + .45);
 tl.fromTo('#f-' + part, {opacity: 0, scale: .86, transformOrigin: '50% 50%'}, {opacity: 1, scale: 1, duration: .45, ease: 'back.out(1.6)'}, t + .5);
 K.out('#d-' + part, t + .5, .25);
 K.out('#tg-' + part + '-todo', t + .7, .12); K.show('#tg-' + part + '-ok', t + .72, .2);
 K.label(w, t + .9, 9.9);
};
fit('k1', 'canopy', 4.5, -610, -15, 'w1');
fit('k2', 'frame', 6.0, -630, 25, 'w2');
fit('k3', 'handle', 7.4, -560, 45, 'w3');
// 셋째 장면: 완성된 우산 위로 빗방울이 떨어져 튕겨 나간다(게임 완성 장면과 같은 움직임).
// 아래쪽 두 줄 자막 자리를 비우려고 우산 판을 꼭대기 기준으로 살짝 줄인다.
K.cam(9.95, .9, 610, 260, .6);
[[96, -46], [60, -34], [38, 30], [60, 34], [96, 46]].forEach(([hit, dx], i) => {
 const t = 9.95 + i * .2;
 tl.fromTo('#rd' + i, {opacity: 0, x: 0, y: 0}, {opacity: 1, duration: .15}, t);
 tl.to('#rd' + i, {y: hit, duration: .6, ease: 'power1.in'}, t);
 tl.to('#rd' + i, {x: dx, y: hit + 90, opacity: 0, duration: .6, ease: 'power1.out'}, t + .6);
});
K.close(11.0, 11.6, 12.6);`,
 },
 S03: {
  title: '조건은 같게, 재료만 다르게', npc: 'dandani',
  question: '같은 힘으로 누르면 재료마다 다를까?',
  conclusion: {words: ['조건은', '같게,', '재료만', '바꿔'], key: [0, 1]},
  props: `<g id="press">${floor(300, 820, 556)}${floor(300, 820, 846)}
   <rect x="360" y="470" width="400" height="80" rx="10" fill="none" stroke="#214D43" stroke-width="3" stroke-dasharray="10 9" opacity=".55"/>
   <rect id="rub" x="360" y="470" width="400" height="80" rx="14" fill="#E98981" stroke="#214D43" stroke-width="5"/>
   <rect x="360" y="760" width="400" height="80" rx="4" fill="none" stroke="#214D43" stroke-width="3" stroke-dasharray="10 9" opacity=".55"/>
   <rect id="met" x="360" y="760" width="400" height="80" rx="4" fill="#AAB7C8" stroke="#214D43" stroke-width="5"/>
   ${presser('p1', 470, 332)}${presser('p2', 470, 622)}</g>
   ${/* 2026-12-11 셋째 장면(10~15초): 게임 시험 길과 같은 재료로 — 빛은 투명 플라스틱·나무, 물은 나무·불투명 플라스틱, 힘은 고무·금속. 색은 src/domain/model.ts sampleColors. */''}
   ${[['t1', 380, ['#90D2DE', '#6E9A92', 'fill-opacity=".6"'], ['url(#wood)', '#7A5530', '']], ['t2', 700, ['url(#wood)', '#7A5530', ''], ['#F3C864', '#214D43', '']], ['t3', 1020, ['#E98981', '#214D43', ''], ['#AAB7C8', '#214D43', '']]].map(([id, cx, a, b]) => `<g id="${id}">${floor(cx - 140, cx + 140, 782)}
    <rect x="${cx - 122}" y="722" width="110" height="56" rx="${id === 't3' ? 12 : 6}" fill="${a[0]}" ${a[2]} stroke="${a[1]}" stroke-width="5"/>
    <rect x="${cx + 12}" y="722" width="110" height="56" rx="${id === 't3' ? 4 : 6}" fill="${b[0]}" ${b[2]} stroke="${b[1]}" stroke-width="5"/>
    ${id === 't1' ? `<polygon id="t1-beam" points="${cx - 26},560 ${cx + 26},560 ${cx + 132},716 ${cx - 132},716" fill="#F7D774" fill-opacity=".55"/><rect x="${cx - 22}" y="452" width="44" height="52" rx="8" fill="#8FA39B" stroke="#214D43" stroke-width="5"/><circle cx="${cx}" cy="530" r="36" fill="#F6D45E" stroke="#214D43" stroke-width="5"/>
      <ellipse id="t1-lit" cx="${cx - 67}" cy="788" rx="62" ry="11" fill="#F2C335"/><ellipse id="t1-shade" cx="${cx + 67}" cy="788" rx="62" ry="11" fill="#214D43" fill-opacity=".28"/>`
     : id === 't2' ? `<rect x="${cx - 20}" y="452" width="40" height="56" rx="16" fill="#8FA39B" stroke="#214D43" stroke-width="5"/><path d="M${cx - 9} 508 L${cx - 9} 566 L${cx} 584 L${cx + 9} 566 L${cx + 9} 508Z" fill="#EEF7F4" stroke="#6E9A92" stroke-width="5" stroke-linejoin="round"/>
      <ellipse id="t2-stain" cx="${cx - 67}" cy="736" rx="48" ry="11" fill="#5A3A1E" fill-opacity=".62"/><g id="t2-drops">${[cx - 67, cx + 67].map((x, i) => `<path id="t2-d${i + 1}" d="M${x} 640 Q${x + 20} 672 ${x + 20} 686 A20 20 0 0 1 ${x - 20} 686 Q${x - 20} 672 ${x} 640Z" fill="#5CC4D6" stroke="#3FA0B6" stroke-width="5" stroke-linejoin="round"/>`).join('')}</g>`
     : `<g id="t3-press">${[cx - 122, cx + 12].map(x => `<rect x="${x + 40}" y="630" width="30" height="42" fill="#8FA39B" stroke="#214D43" stroke-width="5"/><rect x="${x}" y="670" width="110" height="44" rx="10" fill="#8FA39B" stroke="#214D43" stroke-width="5"/>`).join('')}</g>`}</g>`).join('')}
   <g id="force"><path d="M900 380 L900 520" stroke="#D99A1E" stroke-width="8" stroke-linecap="round"/><path d="M880 498 L900 528 L920 498" fill="none" stroke="#D99A1E" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M900 670 L900 810" stroke="#D99A1E" stroke-width="8" stroke-linecap="round"/><path d="M880 788 L900 818 L920 788" fill="none" stroke="#D99A1E" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>`,
  notes: `<div class="note" id="n1" style="left:220px;top:486px">부드러운 고무</div><div class="note" id="n2" style="left:270px;top:776px">금속</div><div class="lab" id="same" style="left:900px;top:600px"><div class="card"><span class="sub">같은 힘</span></div></div>${[['빛', 380], ['물', 700], ['힘', 1020]].map(([w, x], i) => `<div class="note" id="tn${i + 1}" style="left:${x}px;top:806px;font-size:56px;font-weight:700;color:#214D43">${w}</div>`).join('')}`,
  labels: [
   {id: 'l1', x: 1110, y: 420, main: '눌렸다가', sub: '다시 돌아와', to: [760, 506], accent: true},
   {id: 'l2', x: 1110, y: 760, main: '거의 그대로', to: [760, 800]},
  ],
  anim: `
K.open(.7, 3.8);
K.show('#n1', 1.8); K.show('#n2', 2.3);
tl.fromTo('#p1', {y: -40, opacity: 0}, {y: 0, opacity: 1, duration: .5, ease: 'expo.out'}, 3.0);
tl.fromTo('#p2', {y: -40, opacity: 0}, {y: 0, opacity: 1, duration: .5, ease: 'expo.out'}, 3.2);
K.cam(5.0, 1.06, 600, 640);
K.show('#force', 5.2); K.reveal('#same .card', 5.3);
tl.to(['#p1','#p2'], {y: 80, duration: .35, ease: 'power2.in'}, 5.8);
tl.to('#p1', {y: 110, duration: .35, ease: 'power2.out'}, 6.15);
tl.to('#rub', {scaleY: .625, transformOrigin: '50% 100%', duration: .35, ease: 'power2.out'}, 6.15);
K.out('#force', 6.4);
tl.to('#p1', {y: -10, duration: .45, ease: 'power2.out'}, 7.0);
tl.to('#p2', {y: -10, duration: .45, ease: 'power2.out'}, 7.0);
tl.to('#rub', {scaleY: 1, duration: .8, ease: 'elastic.out(1, 0.45)'}, 7.0);
K.label('l1', 7.7, 9.5); K.label('l2', 8.4, 9.5);
K.out('#same .card', 9.8);
K.out(['#n1', '#n2'], 9.6); K.out('#press', 9.7, .3);
K.cam(10.0, 1, 600, 640, .7);
// 셋째 장면: 빛 → 물 → 힘 순서로 하나씩 놓는다(세 개가 한꺼번에 나오지 않게). 11.9초부터는 멈춘 그림.
K.show('#t1', 10.3, .35); K.show('#tn1', 10.3); tl.fromTo('#t1-beam', {opacity: 0}, {opacity: 1, duration: .35, ease: 'power2.out'}, 10.55);
// 빛: 투명 플라스틱 아래 바닥만 밝아지고, 나무 아래는 그늘.
tl.fromTo(['#t1-lit', '#t1-shade'], {opacity: 0}, {opacity: 1, duration: .3, ease: 'power2.out'}, 10.75);
K.show('#t2', 10.8, .35); K.show('#tn2', 10.8); tl.fromTo('#t2-drops', {y: -46}, {y: 0, duration: .4, ease: 'power2.in'}, 10.95);
// 물: 나무 위 물방울은 스며들어 얼룩만 남고, 불투명 플라스틱 위 물방울은 동그랗게 남는다.
tl.to('#t2-d1', {y: 30, scaleY: .25, opacity: 0, transformOrigin: '50% 100%', duration: .4, ease: 'power2.in'}, 11.4);
tl.fromTo('#t2-stain', {opacity: 0}, {opacity: 1, duration: .3, ease: 'power2.out'}, 11.55);
tl.to('#t2-d2', {y: 16, duration: .18, ease: 'power2.in'}, 11.4);
K.show('#t3', 11.3, .35); K.show('#tn3', 11.3); tl.fromTo('#t3-press', {y: -34}, {y: 0, duration: .35, ease: 'power2.in'}, 11.45);
K.close(10.4, 11.0, 12.0);`,
 },
 S04: {
  title: '성질을 알면 쓰임이 보여', npc: 'dandani',
  question: '관찰창에는 어떤 재료가 필요할까?',
  conclusion: {words: ['성질을', '알면', '쓰임이', '보여'], key: [0]},
  props: `<rect id="win" x="224" y="538" width="342" height="174" rx="16" fill="none" stroke="#D99A1E" stroke-width="7" stroke-dasharray="16 12" opacity="0"/>
   ${ring('corner', 590, 488, 62)}
   <g id="rig1">${lamp(760, 470)}
    <polygon id="beam" points="760,440 1200,370 1200,570 760,500" fill="#F7D774" fill-opacity=".55"/>
    <rect x="950" y="392" width="34" height="156" rx="6" fill="#C6EAF3" fill-opacity=".8" stroke="#6E9A92" stroke-width="5"/>
    <rect x="1196" y="360" width="22" height="220" rx="6" fill="#fff" stroke="#214D43" stroke-width="5"/>
    <ellipse id="spot" cx="1196" cy="470" rx="14" ry="62" fill="#F2C335"/></g>
   <g id="rig2">${floor(860, 1220, 646)}
    <rect id="rub" x="920" y="566" width="240" height="76" rx="14" fill="#E98981" stroke="#214D43" stroke-width="5"/>
    ${presser('p1', 950, 440)}</g>`,
  pics: pic('inv', 'invention', 160, 300, 560, 560),
  labels: [
   {id: 'l1', x: 970, y: 300, main: '빛이 통과해', to: [967, 410], accent: true},
   {id: 'l2', x: 1040, y: 360, main: '눌렸다가 돌아와', to: [1040, 566]},
  ],
  anim: `
K.open(.6, 3.0);
K.ring('#win', 2.0, 4.9);
K.show('#rig1', 3.1);
tl.fromTo('#beam', {opacity: 0}, {opacity: 1, duration: .35, ease: 'power2.out'}, 3.5);
tl.fromTo('#spot', {opacity: 0}, {opacity: 1, duration: .25}, 3.8);
K.label('l1', 4.0, 4.9);
K.out('#rig1', 4.9);
tl.fromTo('#rig2', {opacity: 0}, {opacity: 1, duration: .3, ease: 'power2.out'}, 5.3);
K.ring('#corner', 5.3, 9.8);
tl.to('#p1', {y: 56, duration: .35, ease: 'power2.in'}, 6.0);
tl.to('#p1', {y: 86, duration: .3, ease: 'power2.out'}, 6.35);
tl.to('#rub', {scaleY: .6, transformOrigin: '50% 100%', duration: .3, ease: 'power2.out'}, 6.35);
tl.to('#p1', {y: -6, duration: .4, ease: 'power2.out'}, 7.0);
tl.to('#rub', {scaleY: 1, duration: .8, ease: 'elastic.out(1, 0.45)'}, 7.0);
K.label('l2', 7.8, 9.8);
K.out('#rig2', 9.8);
tl.to('#inv', {x: 280, duration: .8, ease: 'power2.inOut'}, 10.0);
tl.to('#win', {x: 280, opacity: 1, duration: .8, ease: 'power2.inOut'}, 10.0);
tl.to('#corner', {x: 280, opacity: 1, duration: .8, ease: 'power2.inOut'}, 10.0);
K.close(10.5, 11.1, 12.1);`,
 },
 S05: {
  title: '용기만 바꾼 나무토막', npc: 'banguli',
  question: '용기만 바꾸면 토막은 어떻게 될까?',
  conclusion: {words: ['옮긴', '토막은', '모양과', '부피가', '그대로'], key: [4]},
  props: `${floor(180, 1200, 868)}${glass('c1', 220, 520, 200, 340)}${glass('c2', 520, 680, 400, 180)}${glass('c3', 1020, 380, 120, 480)}
   <rect id="ghost" x="275" y="770" width="90" height="90" rx="6" fill="none" stroke="#214D43" stroke-width="4" stroke-dasharray="10 8" opacity="0"/>
   <rect id="block" x="275" y="770" width="90" height="90" rx="6" fill="url(#wood)" stroke="#7A5530" stroke-width="5"/>`,
  notes: `<div class="note" style="left:320px;top:884px">처음 컵</div><div class="note" style="left:720px;top:884px">넓은 용기</div><div class="note" style="left:1080px;top:884px">길쭉한 용기</div>`,
  labels: [
   {id: 'l0', x: 320, y: 410, main: '나무토막', to: [320, 770]},
   {id: 'l1', x: 720, y: 560, main: '모양 그대로', to: [720, 770]},
   {id: 'l2', x: 840, y: 330, main: '부피 그대로', to: [1080, 770], accent: true},
  ],
  anim: `
K.open(.7, 3.0);
tl.fromTo('#block', {y: -420}, {y: 0, duration: .55, ease: 'power2.in'}, 1.2);
tl.to('#block', {y: -14, duration: .12, ease: 'power2.out'}, 1.75).to('#block', {y: 0, duration: .14, ease: 'power2.in'}, 1.87);
tl.fromTo('#ghost', {opacity: 0}, {opacity: 1, duration: .3}, 2.4);
K.label('l0', 3.3, 4.9);
const moveBlock = (t, x, rise) => {
 tl.to('#block', {y: rise, duration: .24, ease: 'power2.out'}, t);
 tl.to('#block', {x, duration: .34, ease: 'power2.inOut'}, t + .24);
 tl.to('#block', {y: 0, duration: .24, ease: 'power2.in'}, t + .58);
};
moveBlock(5.3, 400, -390);
K.label('l1', 6.3, 6.9);
moveBlock(7.0, 760, -510);
K.label('l2', 8.1);
tl.to('#ghost', {x: 760, duration: .7, ease: 'power2.inOut'}, 10.2);
tl.to('#ghost', {stroke: '#D99A1E', strokeWidth: 7, duration: .2}, 10.9);
K.close(11.2, 11.7, 12.6);`,
 },
 S06: {
  title: '물높이가 달라도 양은 같아', npc: 'banguli',
  question: '옮겨 부으면 물의 양이 줄까?',
  conclusion: {words: ['물은', '액체,', '모래알은', '고체'], key: [1, 3]},
  // 2026-12-11 게임 활동 순서대로: 처음 컵 → 넓은 용기 → 길쭉한 용기 → 처음 컵으로 물을 옮긴 뒤, 같은 용기에 모래를 붓고 알갱이를 확대한다.
  props: `${floor(180, 1260, 868)}<defs><pattern id="sand" patternUnits="userSpaceOnUse" width="150" height="150"><image href="assets/img/sand-quartz.webp" width="150" height="150"/></pattern></defs>
   ${glass('a', 240, 500, 200, 360)}${water('wa', 240, 500, 200, 360, 180)}
   <path id="sa" d="M246 860 L246 770 Q340 730 434 770 L434 860Z" fill="url(#sand)" stroke="#C9A86A" stroke-width="3" opacity="0"/>
   ${glass('b', 560, 700, 440, 160)}${water('wb', 560, 700, 440, 160, 0)}
   <path id="sb" d="M566 860 L566 850 Q780 690 994 850 L994 860Z" fill="url(#sand)" stroke="#C9A86A" stroke-width="3" opacity="0"/>
   <g id="cgrp">${glass('c', 1100, 400, 100, 460)}${water('wc', 1100, 400, 100, 460, 0)}</g>
   <line id="ref" x1="214" y1="680" x2="466" y2="680" stroke="#D99A1E" stroke-width="6" stroke-dasharray="16 10" stroke-linecap="round"/>
   <path id="ar1" d="M340 470 Q560 330 770 650" fill="none" stroke="#214D43" stroke-width="7" stroke-linecap="round"/>
   <path id="ar2" d="M800 660 Q980 330 1150 380" fill="none" stroke="#214D43" stroke-width="7" stroke-linecap="round"/>
   <path id="ar3" d="M1150 370 Q760 250 350 470" fill="none" stroke="#214D43" stroke-width="7" stroke-linecap="round"/>
   <path id="ar4" d="M340 740 Q560 600 760 790" fill="none" stroke="#214D43" stroke-width="7" stroke-linecap="round"/>
   <line id="zl" x1="830" y1="800" x2="1132" y2="600" stroke="#214D43" stroke-width="4" stroke-dasharray="12 10" opacity="0"/>`,
  // 확대 창: 게임 「알갱이 확대 관찰」과 같은 모래 더미 그림을 같은 자리·배율로 잘라 보여 준다.
  pics: `<div class="pic" id="zoom" style="left:1110px;top:380px;width:300px;height:300px;border-radius:50%;overflow:hidden;border:6px solid #214D43;background:#fff"><img src="assets/img/sand-observation.webp" alt="" style="position:absolute;filter:none;max-width:none;width:2455px;height:1227px;left:-1038px;top:-750px" /></div>`,
  notes: `<div class="note" style="left:340px;top:884px">처음 컵</div><div class="note" style="left:780px;top:884px">넓은 용기</div><div class="note" id="nc" style="left:1150px;top:884px">길쭉한 용기</div>`,
  labels: [
   {id: 'l0', x: 340, y: 400, main: '처음 물 높이', to: [380, 680], accent: true},
   {id: 'l1', x: 780, y: 560, main: '낮게', to: [780, 785]},
   {id: 'l2', x: 900, y: 450, main: '높게', to: [1100, 512]},
   {id: 'l3', x: 760, y: 560, main: '처음 기준선과 같아', to: [466, 680], accent: true},
  ],
  anim: `
K.open(.7, 2.4);
K.label('l0', 1.0, 2.5);
// 1장면: 처음 컵 → 넓은 용기(낮고 넓게)
K.draw('#ar1', 2.6, .3); K.out('#ar1', 3.9);
tl.to('#wa', {attr: {y: 860, height: 0}, duration: 1.1, ease: 'power1.inOut'}, 2.8);
tl.to('#wb', {attr: {y: 778, height: 82}, duration: 1.1, ease: 'power1.inOut'}, 2.85);
K.label('l1', 3.9, 4.9);
// 2장면: 넓은 용기 → 길쭉한 용기(높고 좁게) → 처음 컵(기준선과 같아)
K.draw('#ar2', 5.0, .3); K.out('#ar2', 6.3);
tl.to('#wb', {attr: {y: 860, height: 0}, duration: 1.0, ease: 'power1.inOut'}, 5.2);
tl.to('#wc', {attr: {y: 500, height: 360}, duration: 1.0, ease: 'power1.inOut'}, 5.25);
K.label('l2', 6.3, 7.3);
K.draw('#ar3', 7.4, .3); K.out('#ar3', 8.6);
tl.to('#wc', {attr: {y: 860, height: 0}, duration: 1.0, ease: 'power1.inOut'}, 7.6);
tl.to('#wa', {attr: {y: 680, height: 180}, duration: 1.0, ease: 'power1.inOut'}, 7.65);
tl.to('#ref', {strokeWidth: 10, duration: .2}, 8.65);
K.label('l3', 8.7, 9.75);
// 3장면: 같은 컵에 모래 — 부으면 쌓이고, 확대하면 알갱이 하나하나가 제 모양 그대로
K.out(['#wa', '#ref', '#cgrp', '#nc'], 9.8, .25);
K.show('#sa', 10.05, .3);
K.draw('#ar4', 10.4, .3); K.out('#ar4', 11.2);
tl.to('#sa', {scaleY: 0, transformOrigin: '50% 100%', duration: .7, ease: 'power1.inOut'}, 10.55);
tl.fromTo('#sb', {opacity: 1, scaleY: 0, transformOrigin: '50% 100%'}, {scaleY: 1, duration: .7, ease: 'power1.inOut'}, 10.6);
tl.fromTo('#zl', {opacity: 0}, {opacity: 1, duration: .2}, 11.25);
tl.fromTo('#zoom', {opacity: 0, scale: .3, transformOrigin: '0% 100%'}, {opacity: 1, scale: 1, duration: .45, ease: 'expo.out'}, 11.3);
K.close(11.9, 12.3, 12.8);`,
 },
 S07: {
  title: '빈 컵에도 공기가 있어', npc: 'barami',
  question: '컵을 거꾸로 넣으면 휴지가 젖을까?',
  conclusion: {words: ['공기도', '공간을', '차지해'], key: [1]},
  props: `<rect x="260" y="560" width="920" height="400" rx="18" fill="#F3FAF8" stroke="#6E9A92" stroke-width="7"/>
   <rect x="267" y="640" width="906" height="313" rx="12" fill="#7FD0DE" fill-opacity=".85"/>
   <g id="cup">
    <rect x="604" y="234" width="232" height="296" rx="12" fill="#F7FBFA"/>
    <rect id="inw" x="604" y="530" width="232" height="0" fill="#7FD0DE" fill-opacity=".95"/>
    <path id="tissue" d="M650 244 q30 -6 60 4 q34 -10 70 2 q12 26 -4 48 q-30 12 -62 2 q-34 10 -60 -6 q-14 -24 -4 -50z" fill="#fff" stroke="#9DB6AC" stroke-width="4"/>
    ${invCup('cupline', 600, 230, 240, 300)}
   </g>
   <g id="down"><path d="M960 250 L960 440" stroke="#214D43" stroke-width="8" stroke-linecap="round"/><path d="M938 414 L960 446 L982 414" fill="none" stroke="#214D43" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>`,
  labels: [
   {id: 'l0', x: 1020, y: 290, main: '마른 휴지', to: [800, 270]},
   {id: 'l1', x: 1110, y: 500, main: '입구를 아래로', sub: '곧게 넣어', to: null},
   {id: 'l2', x: 1040, y: 700, main: '공기', to: [790, 690], accent: true},
   {id: 'l3', x: 1040, y: 470, main: '휴지는 말라 있어', to: [770, 565]},
  ],
  anim: `
K.open(.7, 3.1);
tl.fromTo('#tissue', {x: -330, y: 120, opacity: 0}, {x: 0, y: 0, opacity: 1, duration: .8, ease: 'power2.inOut'}, 1.4);
K.label('l0', 3.3, 4.9);
K.show('#down', 5.1); K.label('l1', 5.3, 7.4);
tl.to('#cup', {y: 300, duration: 1.6, ease: 'power2.inOut'}, 5.5);
tl.to('#inw', {attr: {y: 500, height: 30}, duration: .6, ease: 'power2.out'}, 6.6);
K.out('#down', 7.2);
K.cam(7.6, 1.08, 720, 700, .9);
K.label('l2', 10.2); K.label('l3', 10.8);
K.close(11.5, 12.0, 12.8);`,
 },
 S08: {
  title: '공기가 나가면 물이 들어와', npc: 'barami',
  question: '공기가 나갈 길을 열면 어떻게 될까?',
  conclusion: {words: ['공기는', '공간을', '차지해'], key: [1]},
  // 2026-12-11 게임 활동 순서대로: 같은 깊이의 두 컵 중 한쪽만 구멍을 열어 비교한 뒤, 손펌프로 공기주머니에 공기를 넣는다.
  props: `<g id="tank"><rect x="200" y="400" width="1020" height="580" rx="18" fill="#F3FAF8" stroke="#6E9A92" stroke-width="7"/>
   <rect x="207" y="440" width="1006" height="533" rx="12" fill="#7FD0DE" fill-opacity=".85"/>
   <rect x="344" y="564" width="212" height="296" fill="#F7FBFA"/><rect x="344" y="830" width="212" height="30" fill="#7FD0DE"/>
   <rect x="764" y="564" width="212" height="296" fill="#F7FBFA"/><rect id="inB" x="764" y="830" width="212" height="30" fill="#7FD0DE"/>
   ${invCup('ca', 340, 560, 220, 300)}${invCup('cb', 760, 560, 220, 300)}
   <rect x="852" y="552" width="36" height="16" fill="#F7FBFA"/>
   <rect id="cap" x="846" y="540" width="48" height="22" rx="6" fill="#E8A06A" stroke="#214D43" stroke-width="4"/>
   <line id="depth" x1="300" y1="860" x2="1020" y2="860" stroke="#D99A1E" stroke-width="6" stroke-dasharray="16 10" stroke-linecap="round"/>
   ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<circle class="bub" id="b${i}" cx="${862 + (i % 3) * 8}" cy="548" r="${11 + (i % 4) * 2}" fill="#fff" fill-opacity=".7" stroke="#3FA0B6" stroke-width="4" opacity="0"/>`).join('')}</g>
   ${bagScene}`,
  notes: `<div class="note" id="np" style="left:378px;top:786px">손펌프</div><div class="note" id="nq" style="left:940px;top:786px">공기주머니</div>`,
  labels: [
   {id: 'l0', x: 660, y: 945, main: '같은 깊이', to: null, accent: true},
   {id: 'l1', x: 1330, y: 470, main: '구멍 열기', to: [880, 540]},
   {id: 'l2', x: 1330, y: 610, main: '기포', to: [900, 495]},
   {id: 'l3', x: 1330, y: 760, main: '물이 들어와', to: [930, 700], accent: true},
   {id: 'l4', x: 450, y: 480, main: '공기 그대로', to: [450, 640]},
  ],
  anim: `
K.open(.7, 2.4);
K.draw('#depth', 1.2, .5); K.label('l0', 1.6, 4.6);
// 1장면: 구멍을 열자 기포가 빠져나온다
K.label('l1', 2.6, 4.4);
tl.to('#cap', {x: 40, y: -60, rotation: 30, transformOrigin: '50% 50%', duration: .45, ease: 'power2.out'}, 2.9);
K.out('#cap', 3.8);
for (let i = 0; i < 10; i++) { const t = 3.3 + i * .36; tl.fromTo('#b' + i, {y: 0, opacity: 0}, {opacity: 1, duration: .1}, t); tl.to('#b' + i, {y: -112 - (i % 2) * 6, x: (i % 2 ? 10 : -8), duration: .8, ease: 'power1.in'}, t); tl.to('#b' + i, {opacity: 0, duration: .12}, t + .78); }
K.label('l2', 3.8, 7.0);
// 2장면: 열린 컵에만 물이 차오르고, 닫힌 컵에는 공기가 남는다
tl.to('#inB', {attr: {y: 576, height: 284}, duration: 4.0, ease: 'power1.inOut'}, 3.3);
K.label('l3', 5.6, 9.6); K.label('l4', 6.4, 9.6);
K.out('#tank', 9.7, .3);
// 3장면: 손펌프를 세 번 누를 때마다 공기가 관을 지나 납작한 주머니가 부푼다
K.show('#bag', 10.0, .3); K.show(['#np', '#nq'], 10.2);
[10.5, 11.1, 11.7].forEach((t, n) => {
 tl.to('#rod', {y: 30, duration: .2, ease: 'power2.in'}, t);
 tl.to('#rod', {y: 0, duration: .3, ease: 'power2.out'}, t + .3);
 [0, 1, 2].forEach(i => { const s = t + .15 + i * .1; tl.set('#pf' + i, {attr: {cx: 132, cy: 197}, opacity: 1}, s); tl.to('#pf' + i, {attr: {cx: 186}, duration: .18, ease: 'none'}, s); tl.to('#pf' + i, {attr: {cy: 140}, duration: .14, ease: 'none'}, s + .18); tl.to('#pf' + i, {attr: {cx: 236, cy: 134}, duration: .12, ease: 'none'}, s + .32); tl.set('#pf' + i, {opacity: 0}, s + .45); });
 if (n === 0) { K.out('#pouch0', t + .45, .12); tl.fromTo('#pouch1', {opacity: 0, scaleY: .32, transformOrigin: '50% 50%'}, {opacity: 1, scaleY: .5, duration: .3, ease: 'back.out(1.6)'}, t + .45); }
 else tl.to('#pouch1', {scaleY: n === 1 ? .75 : 1, duration: .3, ease: 'back.out(1.6)'}, t + .45);
});
K.show('#airflow', 12.3, .25);
K.close(12.0, 12.5, 12.9);`,
 },
 // 2026-12-11 발명 제작소가 공기 물대포로 바뀜(docs/WATER-CANNON-20261211.md). 병·마개·관 모양은 src/components/WaterCannon.tsx 와 같다.
 S09: {
  title: '고체·액체·기체가 함께 일해', npc: 'tori',
  question: '물대포는 어떻게 물을 쏠까?',
  conclusion: {words: ['공기가', '물을', '밀어내'], key: [0]},
  props: `${floor(140, 1250, 902)}${pumpRig('p9', 180, 520, 150, 380)}
   ${bottle('b9', 520, 900, 3, false)}
   <path id="tube9" d="M662 880 V330 Q662 306 688 306 H846" fill="none" stroke="#5f8a86" stroke-width="12" stroke-linecap="round"/>
   <path id="hose9" d="M307 843 C470 840 430 280 618 356" fill="none" stroke="#3f6f6a" stroke-width="14" stroke-linecap="round"/>
   <path id="stopper9" d="M584 350 H696 V372 H684 L678 418 H602 L596 372 H584 Z" fill="#E98981" stroke="#214D43" stroke-width="5" stroke-linejoin="round"/>
   <path id="nozzle9" d="M842 294 L890 302 V318 L842 326 Z" fill="#d7b25c" stroke="#7a6230" stroke-width="4" stroke-linejoin="round"/>
   <path id="jet9" d="M890 310 Q1070 150 1190 888" fill="none" stroke="#3f9dcc" stroke-width="16" stroke-linecap="round"/>
   <ellipse id="splash9" cx="1190" cy="896" rx="70" ry="12" fill="#3f9dcc" fill-opacity=".55"/>
   <g id="jug"><path id="pour" d="M700 300 Q650 330 642 430" fill="none" stroke="#3f9dcc" stroke-width="12" stroke-linecap="round"/>
    <g transform="translate(700 232) scale(1.8)"><path d="M18 22 H76 Q86 22 86 32 V92 Q86 102 76 102 H28 Q18 102 18 92 Z" fill="#cfeefa" stroke="#214D43" stroke-width="3" stroke-linejoin="round"/>
    <path d="M20 52 H84 V92 Q84 100 76 100 H28 Q20 100 20 92 Z" fill="#3f9dcc" fill-opacity=".85"/>
    <path d="M18 30 L0 38 L18 46" fill="#cfeefa" stroke="#214D43" stroke-width="3" stroke-linejoin="round"/>
    <path d="M86 38 Q108 42 106 64 Q104 80 86 82" fill="none" stroke="#214D43" stroke-width="4"/></g></g>`,
  labels: [
   {id: 'l1', x: 1010, y: 730, tag: '고체', main: '병', to: [700, 760]},
   {id: 'l2', x: 1010, y: 540, tag: '액체', main: '물', to: [800, 370]},
   {id: 'l3', x: 255, y: 380, tag: '기체', main: '공기', to: [255, 545]},
   {id: 'l4', x: 1010, y: 430, main: '고무 마개', sub: '눌려서 꼭 맞아', to: [690, 362], accent: true},
   {id: 'l5', x: 300, y: 320, main: '공기가 모여', to: [600, 520]},
  ],
  anim: `
${PUMP}
K.open(.6, 2.6);
// 1장면: 병(고체)·물(액체)·펌프의 공기(기체)
K.label('l1', 2.7, 4.8); K.label('l2', 3.2, 4.8); K.label('l3', 3.7, 4.8);
// 2장면: 물을 붓고, 고무 마개로 막고, 관을 잇는다
tl.to('#jug', {rotation: -28, svgOrigin: '700 300', duration: .4, ease: 'power2.inOut'}, 5.1);
K.draw('#pour', 5.45, .25);
tl.to('#b9-w', {attr: {y: -96, height: 100}, duration: 1.6, ease: 'power1.inOut'}, 5.6);
K.out('#jug', 7.3);
K.cam(7.4, 1.07, 640, 420);
tl.fromTo('#stopper9', {y: -150, opacity: 0}, {y: 0, opacity: 1, duration: .45, ease: 'back.out(1.6)'}, 7.7);
K.label('l4', 8.2, 9.8);
K.draw('#tube9', 8.9, .5); K.draw('#hose9', 9.0, .5); K.show('#nozzle9', 9.35, .2);
K.cam(9.6, 1, 640, 420, .6);
// 3장면: 펌프를 누를수록 병 위쪽에 공기가 모이고, 물이 관 밖으로 밀려 나간다
[10.15, 10.55, 10.95].forEach((t, i) => { pump('p9', t); K.show('#b9-a' + i, t + .2, .2); });
K.label('l5', 10.5);
tl.to('#b9-w', {attr: {y: -70, height: 74}, duration: .9, ease: 'power1.in'}, 11.35);
K.draw('#jet9', 11.4, .5); K.show('#splash9', 11.85, .2);
K.close(12.1, 12.6, 12.9);`,
 },
 S10: {
  title: '쓰임에 맞게 쏘아 봐', npc: 'tori',
  question: '어디에 얼마나 쏠까?',
  conclusion: {words: ['쓰임에', '맞게', '쏴'], key: [0]},
  stamp: ['물대포', '완성!'],
  props: `${floor(60, 1250, 902)}${pumpRig('p10', 110, 600, 116, 300)}
   ${bottle('b10', 300, 900, 2.2, true)}
   <path d="M405 880 V490 Q405 468 428 468 H516" fill="none" stroke="#5f8a86" stroke-width="10" stroke-linecap="round"/>
   <path d="M209 855 C330 852 300 470 374 510" fill="none" stroke="#3f6f6a" stroke-width="12" stroke-linecap="round"/>
   <path d="M348 507 H428 V523 H420 L414 560 H362 L356 523 H348 Z" fill="#E98981" stroke="#214D43" stroke-width="5" stroke-linejoin="round"/>
   <path d="M512 456 L552 462 V474 L512 480 Z" fill="#d7b25c" stroke="#7a6230" stroke-width="4" stroke-linejoin="round"/>
   <path id="jet1" d="M552 468 Q770 380 960 690" fill="none" stroke="#3f9dcc" stroke-width="14" stroke-linecap="round"/>
   <path id="jet2" d="M552 468 Q660 50 940 300" fill="none" stroke="#3f9dcc" stroke-width="14" stroke-linecap="round"/>
   <g id="puff">${[-18, 0, 18].map(o => `<path class="puff" d="M552 ${468 + o} Q750 ${430 + o} 945 ${590 + o}" fill="none" stroke="#6fb7cf" stroke-width="7" stroke-linecap="round" stroke-dasharray="20 16"/>`).join('')}</g>`,
  pics: pic('plantA', 'plant-dry', 850, 557, 250, 345) + pic('plantB', 'plant-fresh', 850, 557, 250, 345)
   + pic('winA', 'window-dusty', 800, 130, 340, 350) + pic('winB', 'window-clean', 800, 130, 340, 350)
   + pic('micA', 'microscope-dusty', 850, 530, 250, 372) + pic('micB', 'microscope-clean', 850, 530, 250, 372),
  labels: [
   {id: 'l1', x: 1330, y: 560, tag: '화분', main: '펌프 1번', sub: '가까이', to: [975, 660]},
   {id: 'l2', x: 1330, y: 420, tag: '창문', main: '펌프 3번', sub: '더 높이', to: [985, 320], accent: true},
   {id: 'l3', x: 1330, y: 560, tag: '렌즈', main: '공기만', sub: '젖지 않게', to: [990, 580], accent: true},
  ],
  anim: `
${PUMP}
['#plantB', '#winA', '#winB', '#micA', '#micB', '#puff', '#b10-a0', '#b10-a1', '#b10-a2'].forEach(s => tl.set(s, {opacity: 0}, 0));
const on = (s, t, d = .25) => tl.fromTo(s, {opacity: 0}, {opacity: 1, duration: d, immediateRender: false}, t);
const off = (s, t) => tl.fromTo(s, {opacity: 1}, {opacity: 0, duration: .15, immediateRender: false}, t);
K.open(.6, 2.4);
// 1장면: 낮은 화분 — 펌프 한 번
pump('p10', 2.8); on('#b10-a0', 3.0, .2);
K.draw('#jet1', 3.3, .45); on('#plantB', 3.85); off('#plantA', 4.0);
K.label('l1', 3.3, 4.8);
off(['#jet1', '#b10-a0', '#plantB'], 4.85);
// 2장면: 높은 창문 — 펌프 세 번
on('#winA', 5.0);
[5.5, 5.9, 6.3].forEach((t, i) => { pump('p10', t); on('#b10-a' + i, t + .2, .2); });
K.label('l2', 6.0, 9.7);
K.draw('#jet2', 6.9, .5); on('#winB', 7.5); off('#winA', 7.65);
off(['#jet2', '#b10-a0', '#b10-a1', '#b10-a2', '#winB'], 9.75);
// 3장면: 렌즈 — 물을 빼고 공기만
on('#micA', 10.0);
tl.to('#b10-w', {attr: {y: 0, height: 0}, duration: .55, ease: 'power1.in'}, 10.15);
[10.8, 11.15].forEach((t, i) => { pump('p10', t); on('#b10-a' + i, t + .2, .2); });
on('#puff', 11.45, .15); tl.fromTo('.puff', {strokeDashoffset: 0}, {strokeDashoffset: -180, duration: .8, ease: 'none'}, 11.45); off('#puff', 12.25);
K.label('l3', 11.5);
on('#micB', 11.9); off('#micA', 12.05);
K.close(12.3, 12.7, 12.95);`,
 },
};
