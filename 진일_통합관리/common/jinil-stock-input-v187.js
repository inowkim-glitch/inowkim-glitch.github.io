/* 진일 통합관리 V1.8.7 - 재고 수량 큰 입력창 (생산부·테프론부, PC·태블릿 공통)
 * 기존 재고 화면의 수량 칸은 그대로 두고, 칸을 누르면 큰 입력창이 뜹니다.
 * 왼쪽: 어떤 항목인지/현재 수량/새 수량, 오른쪽 위: 큰 숫자 키패드, 오른쪽 아래: 손글씨 칸
 * 연필 버튼 = 손글씨 크게, 숫자 버튼 = 키패드 크게. 손글씨는 태블릿 앱(안드로이드)의 인식 기능으로 숫자로 바뀝니다.
 * 확인을 누르면 기존 칸에 값이 들어가고 기존 저장 흐름(변경 표시 → 저장)이 그대로 동작합니다.
 */
(function(){
'use strict';
const SEL='.stock-v2-item input, td input[aria-label$="재고 수량"]';
let dlg=null,target=null,value='',strokes=[],cur=null,ctx=null,canvas=null,mode='split';
function css(){
 if(document.getElementById('jv187-stock-css'))return;
 const st=document.createElement('style');st.id='jv187-stock-css';
 st.textContent=`
#jv187-stock{width:min(1180px,97vw);max-width:97vw;height:min(760px,94vh);max-height:94vh;padding:0;border:0;border-radius:22px;box-shadow:0 30px 90px #0005;overflow:hidden;font-family:"Pretendard","Noto Sans KR",sans-serif;color:#1f3328}
#jv187-stock::backdrop{background:#10201acc}
#jv187-stock .jvs{display:grid;grid-template-columns:minmax(260px,.9fr) minmax(0,1.5fr);height:100%}
#jv187-stock .jvs-left{background:#eef4ef;padding:28px;display:flex;flex-direction:column;gap:18px;border-right:2px solid #cfdcd2;min-width:0}
#jv187-stock .jvs-what{font-size:18px;color:#4c6656;font-weight:700}
#jv187-stock .jvs-item{font-size:32px;font-weight:900;line-height:1.25;overflow-wrap:anywhere}
#jv187-stock .jvs-cur{font-size:22px;color:#4c6656}
#jv187-stock .jvs-cur b{font-size:30px;color:#1f3328}
#jv187-stock .jvs-val{background:#fff;border:3px solid #26483d;border-radius:16px;min-height:96px;padding:10px 18px;font-size:64px;font-weight:900;text-align:right;letter-spacing:1px;overflow-wrap:anywhere;line-height:1.2}
#jv187-stock .jvs-val.empty{color:#9aa9a0;font-size:34px;display:flex;align-items:center;justify-content:flex-end}
#jv187-stock .jvs-msg{font-size:17px;color:#8b4b00;min-height:24px}
#jv187-stock .jvs-actions{margin-top:auto;display:grid;grid-template-columns:1fr 1.4fr;gap:12px}
#jv187-stock button{font-family:inherit;cursor:pointer;touch-action:manipulation}
#jv187-stock .jvs-cancel,#jv187-stock .jvs-ok{min-height:84px;border-radius:16px;font-size:30px;font-weight:900;border:2px solid #26483d}
#jv187-stock .jvs-cancel{background:#fff;color:#26483d}
#jv187-stock .jvs-ok{background:#26483d;color:#fff}
#jv187-stock .jvs-right{display:grid;grid-template-rows:auto minmax(0,1fr) minmax(0,1fr);gap:12px;padding:18px;min-width:0;min-height:0}
#jv187-stock.pad .jvs-right{grid-template-rows:auto minmax(0,1fr) 0}
#jv187-stock.ink .jvs-right{grid-template-rows:auto 0 minmax(0,1fr)}
#jv187-stock.pad .jvs-ink,#jv187-stock.ink .jvs-pad{display:none}
#jv187-stock .jvs-modes{display:flex;gap:10px;justify-content:flex-end}
#jv187-stock .jvs-modes button{min-height:58px;min-width:150px;border-radius:14px;border:2px solid #8fa898;background:#fff;font-size:22px;font-weight:800;color:#26483d}
#jv187-stock .jvs-modes button.on{background:#26483d;color:#fff;border-color:#26483d}
#jv187-stock .jvs-pad{display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:1fr;gap:10px;min-height:0}
#jv187-stock .jvs-pad button{border-radius:14px;border:2px solid #b9c9bd;background:#fff;font-size:38px;font-weight:900;color:#1f3328;min-height:56px}
#jv187-stock .jvs-pad button:active{background:#dfece2}
#jv187-stock .jvs-pad .fn{background:#f3f6f3;font-size:28px}
#jv187-stock .jvs-ink{display:grid;grid-template-rows:minmax(0,1fr) auto;gap:10px;min-height:0}
#jv187-stock .jvs-ink canvas{width:100%;height:100%;min-height:120px;background:#fff repeating-linear-gradient(0deg,transparent 0 59px,#e6eee8 59px 60px);border:3px dashed #8fa898;border-radius:16px;touch-action:none}
#jv187-stock .jvs-ink-bar{display:flex;gap:10px;justify-content:flex-end}
#jv187-stock .jvs-ink-bar button{min-height:58px;padding:0 22px;border-radius:14px;border:2px solid #8fa898;background:#fff;font-size:22px;font-weight:800;color:#26483d}
#jv187-stock .jvs-ink-bar .go{background:#26483d;color:#fff;border-color:#26483d}
@media(max-width:820px){#jv187-stock{height:96vh}#jv187-stock .jvs{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr)}#jv187-stock .jvs-left{padding:16px;gap:10px;border-right:0;border-bottom:2px solid #cfdcd2}#jv187-stock .jvs-item{font-size:24px}#jv187-stock .jvs-val{font-size:44px;min-height:70px}#jv187-stock .jvs-actions button{min-height:64px;font-size:24px}}
`;
 document.head.append(st);
}
function labelOf(inp){
 const aria=inp.getAttribute('aria-label');
 if(aria)return aria.replace(/ 재고 수량$/,'');
 const item=inp.closest('.stock-v2-item');
 const h=item?.querySelector('.stock-v2-bar button');
 const tab=document.querySelector('.stock-v2 .stock-v2-bar button.primary');
 return ((tab?tab.textContent+' · ':'')+(h?h.textContent.replace(/^[🔒☰]\s*/,''):'재고 항목')).trim();
}
function paint(){
 const v=dlg.querySelector('.jvs-val');
 v.textContent=value||'숫자를 입력하세요';v.classList.toggle('empty',!value);
}
function msg(t){dlg.querySelector('.jvs-msg').textContent=t||''}
function key(k){
 if(k==='⌫')value=value.slice(0,-1);
 else if(k==='C')value='';
 else if(value.length<24)value+=k;
 msg('');paint();
}
function setMode(m){mode=m;dlg.classList.toggle('pad',m==='pad');dlg.classList.toggle('ink',m==='ink');
 dlg.querySelector('[data-m=pad]').classList.toggle('on',m==='pad');dlg.querySelector('[data-m=ink]').classList.toggle('on',m==='ink');
 requestAnimationFrame(fit)}
function fit(){
 if(!canvas)return;const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
 const dpr=window.devicePixelRatio||1;canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);
 ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);ctx.lineWidth=6;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#1f3328';redraw();
}
function redraw(){if(!ctx)return;ctx.clearRect(0,0,canvas.width,canvas.height);for(const s of strokes){ctx.beginPath();s.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke()}}
function clearInk(){strokes=[];redraw()}
async function recognize(){
 if(!strokes.length){msg('손글씨 칸에 숫자를 써 주세요.');return}
 const data=strokes.map(s=>({points:s.map(p=>({x:Math.round(p.x),y:Math.round(p.y),t:p.t}))}));
 const plugin=window.Capacitor?.Plugins?.JinilInk;
 try{
  let text='';
  if(plugin)text=(await plugin.recognize({strokes:data}))?.text||'';
  else if(window.JinilInk?.recognize)text=await window.JinilInk.recognize(JSON.stringify(data));
  else{msg('손글씨 인식은 태블릿 앱에서 사용할 수 있습니다. 숫자 키패드를 이용하세요.');return}
  text=String(text).replace(/[oO]/g,'0').replace(/[lI|]/g,'1').replace(/[^0-9./\-]/g,'');
  if(!text){msg('글씨를 알아보지 못했습니다. 다시 써 주세요.');return}
  value=(value+text).slice(0,24);clearInk();paint();msg('인식한 숫자를 확인하고 [확인]을 누르세요.');
 }catch(e){msg('손글씨 인식 실패: '+(e?.message||e))}
}
function build(){
 css();
 dlg=document.createElement('dialog');dlg.id='jv187-stock';
 dlg.innerHTML=`<div class="jvs"><div class="jvs-left"><div class="jvs-what">재고 수량 입력</div><div class="jvs-item"></div><div class="jvs-cur">현재 수량 <b></b></div><div class="jvs-val"></div><div class="jvs-msg" role="status"></div><div class="jvs-actions"><button type="button" class="jvs-cancel">취소</button><button type="button" class="jvs-ok">확인</button></div></div>
<div class="jvs-right"><div class="jvs-modes"><button type="button" data-m="pad">🔢 숫자 패널</button><button type="button" data-m="ink">✏️ 손글씨</button></div>
<div class="jvs-pad">${['7','8','9','⌫','4','5','6','C','1','2','3','/','0','00','.','-'].map(k=>`<button type="button" class="${/[⌫C/.\-]/.test(k)&&k.length===1?'fn':''}" data-k="${k}">${k}</button>`).join('')}</div>
<div class="jvs-ink"><canvas aria-label="손글씨 칸"></canvas><div class="jvs-ink-bar"><button type="button" data-ink="clear">지우기</button><button type="button" class="go" data-ink="go">숫자로 바꾸기</button></div></div></div></div>`;
 document.body.append(dlg);
 dlg.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>key(b.dataset.k));
 dlg.querySelector('[data-m=pad]').onclick=()=>setMode(mode==='pad'?'split':'pad');
 dlg.querySelector('[data-m=ink]').onclick=()=>setMode(mode==='ink'?'split':'ink');
 dlg.querySelector('[data-ink=clear]').onclick=clearInk;
 dlg.querySelector('[data-ink=go]').onclick=recognize;
 dlg.querySelector('.jvs-cancel').onclick=()=>dlg.close();
 dlg.querySelector('.jvs-ok').onclick=()=>{
  if(target){target.value=value;target.dispatchEvent(new Event('input',{bubbles:true}));target.dispatchEvent(new Event('change',{bubbles:true}))}
  dlg.close();
 };
 dlg.addEventListener('close',()=>{target=null;clearInk()});
 dlg.addEventListener('keydown',e=>{if(/^[0-9./\-]$/.test(e.key)){key(e.key);e.preventDefault()}else if(e.key==='Backspace'){key('⌫');e.preventDefault()}else if(e.key==='Enter'){dlg.querySelector('.jvs-ok').click();e.preventDefault()}});
 canvas=dlg.querySelector('canvas');
 const pos=e=>{const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top,t:Date.now()}};
 canvas.addEventListener('pointerdown',e=>{e.preventDefault();canvas.setPointerCapture(e.pointerId);cur=[pos(e)];strokes.push(cur);redraw()});
 canvas.addEventListener('pointermove',e=>{if(!cur)return;cur.push(pos(e));redraw()});
 const end=()=>{cur=null};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
 window.addEventListener('resize',()=>{if(dlg.open)fit()});
}
function open(inp){
 if(!dlg)build();
 target=inp;value=String(inp.value||'');
 dlg.querySelector('.jvs-item').textContent=labelOf(inp);
 dlg.querySelector('.jvs-cur b').textContent=inp.defaultValue||inp.value||'—';
 msg('');paint();setMode('split');dlg.showModal();requestAnimationFrame(fit);
}
document.addEventListener('pointerdown',e=>{
 const inp=e.target.closest?.(SEL);if(!inp||inp.disabled||inp.readOnly)return;
 e.preventDefault();open(inp);
},true);
document.addEventListener('click',e=>{const inp=e.target.closest?.(SEL);if(inp&&!dlg?.open){e.preventDefault();open(inp)}},true);
window.JinilStockInput={open};
})();
