import {Component,type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App';
import {GameProvider} from './state/GameContext';
import {bindFingerTaps} from './finger-taps';
import './styles.css';
import './experience.css';
import './stage-fit.css';
class ErrorBoundary extends Component<{children:ReactNode},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return {failed:true};}render(){if(this.state.failed)return <div className="error-screen"><h1>실험 도구를 다시 준비해야 해</h1><p>저장한 연구 기록은 그대로야. 새로고침해서 이어 해 줘.</p><button onClick={()=>location.reload()}>다시 열기</button></div>;return this.props.children;}}
// Low-power devices (4 GB memory or 4 cores or fewer) drop the glass blur; layout-balance.css swaps in the opaque surfaces.
{const n=navigator as Navigator&{deviceMemory?:number};if((n.deviceMemory??8)<=4||(n.hardwareConcurrency||8)<=4)document.documentElement.dataset.lowPower='true';}
// 2026-12-07 새 배포로 옛 묶음 파일이 사라지면 열려 있던 화면이 지도·활동을 못 불러온다. 연구 기록은 저장돼 있으므로 한 번만 새로 연다(30초 안에 되풀이하지 않는다).
window.addEventListener('vite:preloadError',event=>{const key='material-workshop-mission.chunk-reload';try{if(Date.now()-Number(sessionStorage.getItem(key))<30000)return;sessionStorage.setItem(key,String(Date.now()));}catch{return;}event.preventDefault();location.reload();});
bindFingerTaps(window);
createRoot(document.getElementById('root')!).render(<ErrorBoundary><GameProvider><App/></GameProvider></ErrorBoundary>);

import './glass-surfaces.css';
import './flow-polish.css';
import './layout-balance.css';
import './workshop-ui.css';
import './activity-polish.css';
