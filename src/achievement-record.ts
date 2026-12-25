import './achievement-record.css';
import {achievementLevels,levelText,type AchievementLevel} from './domain/achievement';
import type {Save} from './domain/model';

// The same record twice: a row strip inside the card album (student) and a one-page sheet for the teacher's printer.
// Nothing leaves the device and no name is shown or asked for.
const badge:Record<AchievementLevel,string>={solo:'/assets/map-play/trophy.webp',helped:'/assets/map-play/badge-helped.webp',done:'/assets/map-play/badge-check.webp',trying:'/assets/map-play/medal-blank.webp'};
const esc=(v:string|number)=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]!);
type RecordSave=Pick<Save,'completedScreens'|'achievement'>;

export function recordHtml(s:RecordSave){
 const rows=achievementLevels(s).map(r=>`<li class="ar-row is-${r.level}"><img src="${badge[r.level]}" alt="" aria-hidden="true"><span class="ar-goal">${esc(r.kid)}</span><b class="ar-level">${esc(levelText[r.level])}</b><small>활동 ${r.stagesDone}/${r.stages} · ★ 도움 없이 ${r.noHelp}/${r.asks}</small></li>`).join('');
 // 카드 앨범 안이라 줄마다 「공방」을 붙이지 않는다(2026-12-22, 정리 화면 150자 기준). 교사 인쇄표 열 제목은 「공방 활동」 그대로.
 return `<section class="ar-record" aria-labelledby="ar-title"><div class="ar-head"><h3 id="ar-title">나의 성취 기록</h3><button type="button" class="ar-print" data-album-action="print-record">선생님께 보여 줄 한 장 인쇄</button></div><ul>${rows}</ul></section>`;
}

export function printRecord(s:RecordSave){
 const rows=achievementLevels(s).map(r=>`<tr><th>[${esc(r.code)}]</th><td>${esc(r.kid)}</td><td>${r.stagesDone}/${r.stages}</td><td>${r.asksSolved}/${r.asks}${r.tries?` (시도 ${r.tries}번, 도움 없이 ${r.noHelp}개)`:''}</td><td><img src="${badge[r.level]}" alt="">${esc(levelText[r.level])}</td></tr>`).join('');
 const sheet=document.createElement('div');sheet.className='achievement-sheet';
 sheet.innerHTML=`<h1>물질 공방 대작전 · 성취 기록</h1><p>이 브라우저에 저장된 학습 기록입니다. 이름과 개인정보는 담지 않으며 기기 밖으로 보내지 않습니다. 인쇄일 ${new Date().toLocaleDateString('ko-KR')}</p>
 <table><thead><tr><th>성취기준</th><th>학생이 본 문장</th><th>공방 활동</th><th>새 의뢰 해결</th><th>단계</th></tr></thead><tbody>${rows}</tbody></table>
 <p class="as-rule">혼자 해냈어요: 활동을 모두 마치고 세 번째 도움(골라 본 오답 지우기)을 쓴 의뢰가 없음 · 도움받아 해냈어요: 모두 마쳤고 세 번째 도움을 쓴 의뢰가 있음 · 해냈어요: 모두 마쳤지만 기록이 생기기 전에 푼 의뢰가 있음 · 아직 도전 중: 남은 활동이 있음</p>
 <p class="as-name">학교 <span></span> 학년 <span></span> 반 <span></span> 번호 <span></span> 이름 <span></span></p>`;
 document.body.append(sheet);document.documentElement.dataset.printSheet='achievement';
 const done=()=>{sheet.remove();delete document.documentElement.dataset.printSheet;removeEventListener('afterprint',done);};
 addEventListener('afterprint',done);
 // Let the badge pictures arrive before the print preview takes its snapshot.
 Promise.all([...sheet.querySelectorAll('img')].map(i=>i.decode().catch(()=>{}))).then(()=>window.print());
}
