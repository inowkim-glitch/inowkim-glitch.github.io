/* 진일 통합관리 V1.8.7 - 플러그인(기타블록) 꺼내 놓기
 * 메인 공간 오른쪽 위 [＋ 플러그인] → 플러그인 아이콘 목록 → 끌어서 오른쪽 블록 칸에 놓으면 추가(두 번 눌러도 추가)
 * 오른쪽 칸의 플러그인: 누르면 왼쪽 큰 창에서 열림, × 로 빼기. 회원마다 따로 서버에 저장됩니다.
 */
(function(){
'use strict';
const MODULE='기타블록:메모블록',KIND='dock-v187',LOCAL='jinil-dock-v187-local';
let dock=[],recId=null,loaded=false,saveTimer=0,palette=null,leftId=null,leftEl=null;
const info=()=>window.JinilSync?.info?.()||{};
const BUILTIN=[
 {id:'memo',label:'포스트잇 메모',icon:'📌',where:'left',desc:'메모판에 포스트잇을 붙여 둡니다'},
 {id:'backup',label:'자료 백업',icon:'💾',where:'modal',desc:'우리 부서 자료를 이 컴퓨터에 저장'}
];
function registry(){
 const rel=(window.jv187Plugins||[]).map(p=>({id:'rel:'+p.label,label:p.label,icon:'🧩',where:p.html?'left':'modal',html:p.html,open:p.open,desc:'배포된 기타블록'}));
 return [...BUILTIN,...rel];
}
const find=id=>registry().find(p=>p.id===id);

async function load(){
 const {client,user}=info();
 if(client&&user){
  const {data,error}=await client.from('jinil_workspace_records').select('id,payload').eq('module_key',MODULE).eq('created_by',user.id);
  if(!error){const row=(data||[]).find(r=>r.payload?.kind===KIND);recId=row?.id||null;dock=Array.isArray(row?.payload?.icons)?row.payload.icons:[];loaded=true;return}
 }
 try{dock=JSON.parse(localStorage.getItem(LOCAL)||'[]')}catch{dock=[]}
 loaded=true;
}
function save(){
 clearTimeout(saveTimer);
 saveTimer=setTimeout(async()=>{
  const {client,user}=info();const payload={kind:KIND,icons:dock};
  if(client&&user){try{
   if(recId){const {error}=await client.from('jinil_workspace_records').update({payload}).eq('id',recId);if(error)throw error}
   else{const {data,error}=await client.from('jinil_workspace_records').insert({module_key:MODULE,department:'기타블록',created_by:user.id,payload}).select('id');if(error)throw error;recId=data?.[0]?.id||null}
   return}catch(e){console.warn('[플러그인] 저장 실패',e)}}
  try{localStorage.setItem(LOCAL,JSON.stringify(dock))}catch{}
 },300);
}
const rerender=()=>{try{window.jv187Render?.()}catch(e){console.warn(e)}};
function add(id){if(!dock.includes(id)){dock.push(id);save();rerender()}}
function remove(id){dock=dock.filter(x=>x!==id);save();if(leftId===id)closeLeft();rerender()}

function css(){
 if(document.getElementById('jv187-dock-css'))return;
 const st=document.createElement('style');st.id='jv187-dock-css';
 st.textContent=`
#jv187-plugin-btn{border:1px solid #26483d;background:#26483d;color:#fff;border-radius:10px;padding:8px 16px;min-height:40px;font:800 15px inherit;cursor:pointer;margin-left:10px}
#jv187-plugin-btn[aria-expanded=true]{background:#fff;color:#26483d}
#jv187-palette{position:fixed;z-index:31000;width:min(420px,92vw);background:#fff;border:1px solid #c9d6cc;border-radius:18px;box-shadow:0 24px 60px #0003;padding:16px;font-family:inherit}
#jv187-palette h3{margin:0 0 4px;font-size:18px;color:#1f3328}
#jv187-palette p{margin:0 0 12px;font-size:13px;color:#5b7062}
#jv187-palette .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:10px}
.jv187-pal{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;height:100px;border:2px solid #c3d3c7;border-radius:14px;background:#f7faf7;cursor:grab;touch-action:none;user-select:none;text-align:center;padding:6px;transition:transform .15s,box-shadow .15s}
.jv187-pal:hover{transform:translateY(-3px);box-shadow:0 8px 16px #0002}
.jv187-pal i{font-style:normal;font-size:30px;line-height:1}
.jv187-pal span{font-size:13px;font-weight:800;color:#1f3328}
.jv187-pal.added{opacity:.45;cursor:default}
.jv187-pal.added::after{content:"추가됨";position:absolute;top:6px;right:8px;font-size:11px;font-weight:800;color:#26483d}
.jv187-pal-ghost{position:fixed;z-index:32000;pointer-events:none;width:96px;height:96px;opacity:.9;transform:rotate(-4deg) scale(1.05);box-shadow:0 18px 30px #0004;background:#fff}
body #dashboard #canvas .zone[data-side="right"].jv187-drop{outline:3px dashed #26483d;outline-offset:-6px;background:#26483d12!important}
.tile.jv187-dock{position:relative}
.tile.jv187-dock .jv187-dock-x{position:absolute;top:4px;right:4px;width:24px;height:24px;border-radius:50%;border:0;background:#0000001a;color:#1f3328;font:900 13px/24px inherit;cursor:pointer;opacity:0;transition:opacity .15s;padding:0}
.tile.jv187-dock:hover .jv187-dock-x,.tile.jv187-dock:focus-within .jv187-dock-x{opacity:1}
@media (hover:none){.tile.jv187-dock .jv187-dock-x{opacity:.8}}
.tile.jv187-dock .tile-icon{font-size:20px}
.tile.jv187-dock.on{outline:3px solid #26483d;outline-offset:2px}
body #dashboard #canvas .zone[data-side="left"]{position:relative}
.jv187-left-plugin{position:absolute;inset:0;z-index:20;border-radius:inherit;overflow:hidden;background:#fff}
.jv187-left-plugin>.jv187-lp-close{position:absolute;top:10px;right:12px;z-index:50;min-height:40px;padding:0 14px;border-radius:10px;border:1px solid #c9bb95;background:#fff;font:800 15px inherit;cursor:pointer;color:#3d3420}
.jv187-left-plugin iframe{position:absolute;inset:52px 0 0;width:100%;height:calc(100% - 52px);border:0;background:#fff}
.jv187-left-plugin .jv187-lp-head{position:absolute;inset:0 0 auto;height:52px;display:flex;align-items:center;padding:0 16px;font:800 17px inherit;color:#1f3328;background:#f3f7f3;border-bottom:1px solid #d6e2d8}
.jv187-left-plugin .jm-top{padding-right:110px}
`;
 document.head.append(st);
}

/* 오른쪽 위 버튼 */
function ensureButton(){
 if(document.getElementById('jv187-plugin-btn'))return;
 const count=document.getElementById('count');if(!count)return;
 const b=document.createElement('button');b.id='jv187-plugin-btn';b.type='button';b.textContent='＋ 플러그인';b.setAttribute('aria-expanded','false');
 b.onclick=()=>palette?closePalette():openPalette(b);
 count.after(b);
}
function closePalette(){palette?.remove();palette=null;document.getElementById('jv187-plugin-btn')?.setAttribute('aria-expanded','false')}
function openPalette(btn){
 closePalette();css();
 palette=document.createElement('div');palette.id='jv187-palette';
 palette.innerHTML='<h3>플러그인</h3><p>아이콘을 끌어서 오른쪽 블록 칸에 놓으세요. 두 번 누르면 바로 추가됩니다.</p><div class="grid"></div>';
 const grid=palette.querySelector('.grid');
 for(const p of registry()){
  const t=document.createElement('div');t.className='jv187-pal'+(dock.includes(p.id)?' added':'');t.title=p.desc||p.label;
  t.innerHTML='<i></i><span></span>';t.querySelector('i').textContent=p.icon;t.querySelector('span').textContent=p.label;
  t.addEventListener('dblclick',()=>{add(p.id);closePalette()});
  dragFrom(t,p.id);
  grid.append(t);
 }
 document.body.append(palette);
 const r=btn.getBoundingClientRect();
 palette.style.top=Math.min(window.innerHeight-palette.offsetHeight-10,r.bottom+8)+'px';
 palette.style.left=Math.max(10,Math.min(window.innerWidth-palette.offsetWidth-10,r.right-palette.offsetWidth))+'px';
 btn.setAttribute('aria-expanded','true');
 setTimeout(()=>document.addEventListener('pointerdown',function out(e){if(!palette){document.removeEventListener('pointerdown',out);return}if(!palette.contains(e.target)&&e.target!==btn&&!document.querySelector('.jv187-pal-ghost')){closePalette();document.removeEventListener('pointerdown',out)}}),0);
}
function rightZone(){return document.querySelector('#canvas .independent-column[data-side="right"] .zone')}
function dragFrom(el,id){
 el.addEventListener('pointerdown',e=>{
  if(e.button>0||dock.includes(id))return;
  e.preventDefault();const sx=e.clientX,sy=e.clientY;let ghost=null,over=false;
  const move=ev=>{
   if(!ghost&&Math.hypot(ev.clientX-sx,ev.clientY-sy)<6)return;
   if(!ghost){ghost=el.cloneNode(true);ghost.classList.add('jv187-pal-ghost');document.body.append(ghost);if(palette)palette.style.opacity='.55'}
   ghost.style.left=ev.clientX-48+'px';ghost.style.top=ev.clientY-48+'px';
   const z=rightZone();const hit=document.elementFromPoint(ev.clientX,ev.clientY);over=!!(z&&hit&&z.contains(hit));z?.classList.toggle('jv187-drop',over);
  };
  const up=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);
   rightZone()?.classList.remove('jv187-drop');if(palette)palette.style.opacity='';
   if(ghost){ghost.remove();if(over){add(id);closePalette()}}
  };
  window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
 });
}

/* 왼쪽 큰 창에서 열기 */
function closeLeft(){leftEl?.querySelector('iframe')&&(leftEl.querySelector('iframe').srcdoc='');leftEl?._memo?.destroy();leftEl?.remove();leftEl=null;leftId=null;rerender()}
function openLeft(p){
 if(leftId===p.id){closeLeft();return}
 leftEl?._memo?.destroy();leftEl?.remove();
 leftId=p.id;leftEl=document.createElement('div');leftEl.className='jv187-left-plugin';
 const x=document.createElement('button');x.type='button';x.className='jv187-lp-close';x.textContent='✕ 닫기';x.onclick=closeLeft;
 if(p.id==='memo'){leftEl._memo=window.JinilMemo?.mount(leftEl)}
 else{const h=document.createElement('div');h.className='jv187-lp-head';h.textContent=p.icon+' '+p.label;const f=document.createElement('iframe');f.setAttribute('sandbox','allow-scripts allow-forms');f.setAttribute('referrerpolicy','no-referrer');f.title=p.label;f.srcdoc=p.html||'';leftEl.append(h,f)}
 leftEl.append(x);
 placeLeft();rerender();
}
function placeLeft(){
 if(!leftEl)return;
 const z=document.querySelector('#canvas .independent-column[data-side="left"] .zone');
 if(z&&leftEl.parentElement!==z)z.append(leftEl);
}
function openPlugin(p){
 if(p.where==='left')openLeft(p);
 else if(p.id==='backup')window.JinilBackup?.open();
 else p.open?.();
}

/* 렌더 때마다 호출: 오른쪽 칸에 내 플러그인 아이콘 붙이기 */
function decorate(canvas){
 if(!document.body.classList.contains('jinil-live-authorized'))return;
 css();ensureButton();
 const zone=canvas.querySelector('.independent-column[data-side="right"] .zone');
 if(zone)for(const id of dock){
  const p=find(id);if(!p)continue;
  const t=document.createElement('div');t.className='tile jv187-icon jv187-dock'+(leftId===id?' on':'');t.tabIndex=0;t.setAttribute('role','button');t.title=p.label;t.dataset.plugin=id;
  t.innerHTML='<div class="tile-top"><span class="tile-icon"></span></div><div><div class="tile-title"></div></div><button type="button" class="jv187-dock-x" title="빼기" aria-label="플러그인 빼기">×</button>';
  t.querySelector('.tile-icon').textContent=p.icon;t.querySelector('.tile-title').textContent=p.label;
  t.addEventListener('click',e=>{if(e.target.closest('.jv187-dock-x')){e.stopPropagation();if(confirm('“'+p.label+'” 플러그인을 오른쪽 칸에서 뺄까요?'))remove(id);return}openPlugin(p)});
  t.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openPlugin(p)}});
  t.draggable=false;
  zone.append(t);
 }
 canvas.querySelectorAll('.zone').forEach(x=>{const n=x.querySelectorAll(':scope>.tile').length;x.dataset.count=String(n)});
 placeLeft();
}
async function start(){await load();rerender()}
function stop(){closePalette();if(leftEl){leftEl._memo?.destroy();leftEl.remove()}leftEl=null;leftId=null;dock=[];recId=null;loaded=false;document.getElementById('jv187-plugin-btn')?.remove();window.JinilMemo?.reset?.()}
window.JinilDock={decorate,start,stop,add,remove,open:id=>{const p=find(id);if(p)openPlugin(p)}};
})();
