import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

it('당기던 손가락이 끊기면 시험을 시작하지 않는다: 손을 뗀 pointerup만 놓은 것으로 센다',()=>{
 const source=readFileSync('src/game/ExperimentCanvas.tsx','utf8'),grip=source.slice(source.indexOf('function ElasticSample('));
 expect(grip).toMatch(/if\(e\.type==='pointerup'&&v>=[^\n]*onPull\(\);\}/);
});
