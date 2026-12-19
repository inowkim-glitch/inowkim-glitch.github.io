/* 진일 통합관리 V1.8.7 - 기타블록: 포스트잇 메모
 * 메모판(칸으로 나뉨)에 포스트잇을 압정으로 꽂아 둡니다. 회원마다 따로 서버에 저장됩니다.
 * - [＋ 새 메모] → 따로 뜨는 메모창에 쓰기 (제목 없음)
 * - 메모창을 끌어서 원하는 칸에 놓기 / 메모창 윗부분 더블클릭 → 다음 빈 칸에 순서대로 붙이기
 * - 붙인 메모: 마우스를 대면 살짝 떠오름, 누르면 크게 열림(뒤 화면 흐림), 끌어서 칸 옮기기
 * - 글꼴(윈도우 글꼴), 글자 크기, 굵게·기울임·밑줄, 포스트잇 색, 복사·붙여넣기
 * - 화면이 가로든 세로든 칸이 알맞게 다시 배치됩니다.
 */
(function(){
'use strict';
const COLORS=[
 {id:'yellow',name:'노랑',bg:'#fff27a',edge:'#efd94a'},
 {id:'sky',name:'하늘',bg:'#a9dcf5',edge:'#7fc3e6'},
 {id:'pink',name:'분홍',bg:'#ffb8cf',edge:'#f591b2'},
 {id:'green',name:'연두',bg:'#c9ee9a',edge:'#a8d96e'},
 {id:'orange',name:'주황',bg:'#ffcb85',edge:'#f7ae55'},
 {id:'purple',name:'보라',bg:'#dccbf6',edge:'#bfa6ec'},
 {id:'mint',name:'민트',bg:'#a8ecd9',edge:'#7dd8bf'}
];
const FONTS=['맑은 고딕','굴림','돋움','바탕','궁서','나눔고딕','Arial','Segoe UI','Tahoma','Verdana','Times New Roman','Courier New','Georgia'];
const SIZES=[12,14,16,18,20,24,28,32,40,48];
const MODULE='기타블록:메모블록',KIND='memo-v187',LOCAL='jinil-memo-v187-local';
const color=id=>COLORS.find(c=>c.id===id)||COLORS[0];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- 저장 (회원별) ---------- */
let notes=[],recId=null,saveTimer=0,loaded=false;
const info=()=>window.JinilSync?.info?.()||{};
async function load(){
 const {client,user}=info();
 if(client&&user){
  const {data,error}=await client.from('jinil_workspace_records').select('id,payload,created_by').eq('module_key',MODULE).eq('created_by',user.id);
  if(!error){const row=(data||[]).find(r=>r.payload?.kind===KIND);if(row){recId=row.id;notes=Array.isArray(row.payload.notes)?row.payload.notes:[]}else{recId=null;notes=[]}loaded=true;return}
  console.warn('[메모] 불러오기 실패',error);
 }
 try{notes=JSON.parse(localStorage.getItem(LOCAL)||'[]')}catch{notes=[]}
 loaded=true;
}
function save(){
 clearTimeout(saveTimer);
 saveTimer=setTimeout(async()=>{
  const {client,user}=info();
  const payload={kind:KIND,notes};
  if(client&&user){
   try{
    if(recId){const {error}=await client.from('jinil_workspace_records').update({payload}).eq('id',recId);if(error)throw error}
    else{const {data,error}=await client.from('jinil_workspace_records').insert({module_key:MODULE,department:'기타블록',created_by:user.id,payload}).select('id');if(error)throw error;recId=data?.[0]?.id||null}
    return;
   }catch(e){console.warn('[메모] 저장 실패',e)}
  }
  try{localStorage.setItem(LOCAL,JSON.stringify(notes))}catch{}
 },500);
}

/* ---------- 내용 정리(허용된 서식만 남김) ---------- */
function clean(html){
 const box=document.createElement('div');box.innerHTML=html;
 const ok=new Set(['B','STRONG','I','EM','U','BR','DIV','P','SPAN','FONT','UL','OL','LI']);
 const walk=n=>{
  for(const c of [...n.childNodes]){
   if(c.nodeType===1){
    if(!ok.has(c.tagName)){c.replaceWith(...c.childNodes);continue}
    const ff=c.style?.fontFamily||c.getAttribute('face')||'',fs=c.style?.fontSize||'',fw=c.style?.fontWeight||'';
    for(const a of [...c.attributes])c.removeAttribute(a.name);
    const st=[];if(ff)st.push('font-family:'+ff.replace(/[;"<>]/g,''));if(/^\d+(\.\d+)?px$/.test(fs))st.push('font-size:'+fs);if(fw)st.push('font-weight:'+fw.replace(/[^0-9a-z]/gi,''));
    if(st.length)c.setAttribute('style',st.join(';'));
    walk(c);
   }else if(c.nodeType!==3)c.remove();
  }
 };
 walk(box);return box.innerHTML;
}
const textOf=html=>{const d=document.createElement('div');d.innerHTML=html;return d.textContent||''};

/* ---------- 모양 ---------- */
function css(){
 if(document.getElementById('jv187-memo-css'))return;
 const st=document.createElement('style');st.id='jv187-memo-css';
 st.textContent=`
.jm-board{position:absolute;inset:0;display:flex;flex-direction:column;background:#f4efe3 radial-gradient(#e7dfcc 1px,transparent 1px) 0 0/18px 18px;border-radius:inherit;overflow:hidden;font-family:"맑은 고딕","Malgun Gothic","Pretendard",sans-serif}
.jm-top{display:flex;align-items:center;gap:10px;padding:12px 14px;background:#fffdf7e6;border-bottom:1px solid #e3d9c2}
.jm-top b{font-size:18px;color:#3d3420;margin-right:auto}
.jm-top button{min-height:44px;padding:0 16px;border-radius:11px;border:1px solid #c9bb95;background:#fff;color:#3d3420;font:800 16px inherit;cursor:pointer}
.jm-top .jm-new{background:#26483d;border-color:#26483d;color:#fff}
.jm-grid{position:relative;flex:1;overflow:auto;padding:22px 18px 30px;display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));grid-auto-rows:minmax(190px,auto);gap:26px 20px;align-content:start}
.jm-board .jm-cell{position:relative;border:2px dashed #ddd2b8!important;border-radius:6px;min-height:190px;transition:background .15s,border-color .15s;box-shadow:none!important;background:transparent}
.jm-board .jm-cell.hot{border-color:#26483d!important;background:#26483d14}
.jm-note{position:absolute;inset:0;padding:30px 16px 18px;border-radius:2px 2px 14px 2px;cursor:pointer;overflow:hidden;font-size:16px;line-height:1.45;color:#2b2618;overflow-wrap:anywhere;
 box-shadow:0 2px 3px #0002,0 10px 18px -8px #0004;transform:rotate(var(--rot,0deg));transition:transform .22s cubic-bezier(.2,.8,.3,1.2),box-shadow .22s;touch-action:none;user-select:none}
.jm-note::after{content:"";position:absolute;right:0;bottom:0;width:30px;height:30px;background:linear-gradient(135deg,var(--edge) 0 50%,transparent 50%);border-top-left-radius:6px;box-shadow:-3px -3px 6px #0001;filter:brightness(.95)}
.jm-note:hover{transform:translateY(-7px) rotate(0deg) scale(1.02);box-shadow:0 4px 6px #0002,0 22px 30px -10px #0005;z-index:3}
.jm-note .jm-body{max-height:100%;overflow:hidden;pointer-events:none}
.jm-pin{position:absolute;left:50%;top:-9px;width:24px;height:24px;margin-left:-12px;border-radius:50%;z-index:4;pointer-events:none;
 background:radial-gradient(circle at 35% 30%,#fff 0 12%,var(--pin,#e8504a) 38%,color-mix(in srgb,var(--pin,#e8504a) 70%,#000) 100%);box-shadow:0 3px 4px #0005,inset -2px -3px 4px #0003}
.jm-pin::after{content:"";position:absolute;left:9px;top:18px;width:6px;height:8px;background:#0002;border-radius:50%;filter:blur(2px)}
.jm-note.dragging{opacity:.35}
.jm-ghost{position:fixed;z-index:40000;pointer-events:none;opacity:.92;transform:rotate(-3deg) scale(1.03);box-shadow:0 26px 40px -12px #0007}
.jm-win{position:absolute;z-index:30;width:min(360px,86%);min-height:300px;display:flex;flex-direction:column;border-radius:4px 4px 18px 4px;box-shadow:0 6px 10px #0002,0 30px 50px -16px #0006;overflow:hidden}
.jm-win-head{display:flex;align-items:center;gap:6px;padding:8px 10px;cursor:grab;background:#0000000f;touch-action:none;user-select:none}
.jm-win-head span{flex:1;font-size:13px;font-weight:800;color:#3d3420aa}
.jm-win-head button{border:0;background:#ffffffaa;border-radius:8px;min-height:34px;padding:0 10px;font:800 14px inherit;cursor:pointer;color:#3d3420}
.jm-tools{display:flex;flex-wrap:wrap;gap:5px;padding:6px 8px;background:#ffffff66;border-bottom:1px solid #0000000d}
.jm-tools select,.jm-tools button{height:34px;border:1px solid #0000001f;background:#fffc;border-radius:7px;font:700 14px inherit;color:#2b2618;cursor:pointer;padding:0 7px}
.jm-tools .jm-sw{width:26px;height:26px;padding:0;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #0003;align-self:center}
.jm-tools .jm-sw.on{box-shadow:0 0 0 3px #26483d}
.jm-edit{flex:1;min-height:200px;padding:14px 16px 26px;outline:none;font-size:18px;line-height:1.5;color:#2b2618;overflow:auto;overflow-wrap:anywhere;cursor:text;user-select:text}
.jm-edit:empty::before{content:"여기에 메모를 쓰세요";color:#0005}
.jm-win-foot{display:flex;gap:8px;padding:8px 10px;background:#0000000a}
.jm-win-foot button{flex:1;min-height:46px;border-radius:11px;border:0;font:900 17px inherit;cursor:pointer}
.jm-win-foot .jm-stick{background:#26483d;color:#fff}
.jm-win-foot .jm-del{background:#fff9;color:#8d2c26;flex:.6}
.jm-hint{font-size:12px;color:#3d342099;padding:0 10px 8px}
.jm-modal{position:fixed;inset:0;z-index:35000;display:flex;align-items:center;justify-content:center;background:#20201a40;backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);animation:jmfade .18s}
.jm-modal .jm-win{position:relative;width:min(760px,92vw);height:min(640px,86vh);min-height:0;animation:jmpop .22s cubic-bezier(.2,.8,.3,1.2)}
.jm-modal .jm-edit{font-size:22px}
@keyframes jmfade{from{opacity:0}}@keyframes jmpop{from{transform:scale(.92) translateY(10px);opacity:0}}
@media (orientation:portrait){.jm-grid{grid-template-columns:repeat(auto-fill,minmax(170px,1fr))}}
`;
 document.head.append(st);
}

/* ---------- 서식 도구 ---------- */
function toolbar(edit,note,onColor){
 const t=document.createElement('div');t.className='jm-tools';
 const font=document.createElement('select');font.title='글꼴';font.innerHTML='<option value="">글꼴</option>'+FONTS.map(f=>`<option style="font-family:'${f}'" value="${esc(f)}">${esc(f)}</option>`).join('');
 const size=document.createElement('select');size.title='글자 크기';size.innerHTML='<option value="">크기</option>'+SIZES.map(s=>`<option value="${s}">${s}</option>`).join('');
 const keep=e=>e.preventDefault();
 const cmd=(c,v)=>{edit.focus();document.execCommand('styleWithCSS',false,true);document.execCommand(c,false,v);note.html=clean(edit.innerHTML);save()};
 font.onchange=()=>{if(font.value)cmd('fontName',font.value);font.value=''};
 size.onchange=()=>{const px=size.value;size.value='';if(!px)return;edit.focus();document.execCommand('styleWithCSS',false,false);document.execCommand('fontSize',false,'7');edit.querySelectorAll('font[size="7"]').forEach(f=>{const s=document.createElement('span');s.style.fontSize=px+'px';s.append(...f.childNodes);f.replaceWith(s)});note.html=clean(edit.innerHTML);save()};
 t.append(font,size);
 for(const [c,l,s] of [['bold','굵게','font-weight:900'],['italic','기울임','font-style:italic'],['underline','밑줄','text-decoration:underline']]){const b=document.createElement('button');b.type='button';b.title=l;b.innerHTML=`<span style="${s}">${c==='bold'?'가':c==='italic'?'가':'가'}</span>`;b.onmousedown=keep;b.onclick=()=>cmd(c);t.append(b)}
 for(const c of COLORS){const b=document.createElement('button');b.type='button';b.className='jm-sw'+(note.color===c.id?' on':'');b.title=c.name;b.style.background=c.bg;b.onmousedown=keep;b.onclick=()=>{note.color=c.id;t.querySelectorAll('.jm-sw').forEach(x=>x.classList.toggle('on',x===b));onColor(c);save()};t.append(b)}
 return t;
}
function editor(note,{onStick,onClose,onDelete,big}){
 const c=color(note.color);
 const w=document.createElement('div');w.className='jm-win';w.style.background=c.bg;
 w.innerHTML=`<div class="jm-win-head"><span>${big?'메모':'새 메모 · 끌어서 칸에 놓거나 여기를 더블클릭'}</span><button type="button" class="jm-x" title="닫기">✕</button></div>`;
 const edit=document.createElement('div');edit.className='jm-edit';edit.contentEditable='true';edit.spellcheck=false;edit.innerHTML=note.html||'';
 edit.addEventListener('input',()=>{note.html=clean(edit.innerHTML);note.updated=Date.now();save()});
 edit.addEventListener('paste',e=>{e.preventDefault();const t=(e.clipboardData||window.clipboardData).getData('text/plain');document.execCommand('insertText',false,t)});
 w.append(toolbar(edit,note,col=>{w.style.background=col.bg}),edit);
 const foot=document.createElement('div');foot.className='jm-win-foot';
 if(onDelete){const d=document.createElement('button');d.type='button';d.className='jm-del';d.textContent='삭제';d.onclick=onDelete;foot.append(d)}
 if(onStick){const s=document.createElement('button');s.type='button';s.className='jm-stick';s.textContent='📌 붙이기';s.onclick=onStick;foot.append(s)}
 else{const s=document.createElement('button');s.type='button';s.className='jm-stick';s.textContent='닫기';s.onclick=onClose;foot.append(s)}
 w.append(foot);
 w.querySelector('.jm-x').onclick=onClose;
 setTimeout(()=>edit.focus(),30);
 return w;
}

/* ---------- 메모판 ---------- */
function mount(host){
 css();
 const board=document.createElement('div');board.className='jm-board';
 board.innerHTML='<div class="jm-top"><b>📌 포스트잇 메모</b><button type="button" class="jm-new">＋ 새 메모</button></div><div class="jm-grid"></div>';
 host.append(board);
 const grid=board.querySelector('.jm-grid');
 let win=null,winNote=null;
 const used=()=>new Set(notes.map(n=>n.slot));
 const nextSlot=()=>{const u=used();let i=0;while(u.has(i))i++;return i};
 function cellsCount(){
  const cols=Math.max(1,getComputedStyle(grid).gridTemplateColumns.split(' ').length);
  const rows=Math.max(2,Math.ceil(grid.clientHeight/216));
  const maxSlot=notes.reduce((m,n)=>Math.max(m,n.slot),-1);
  return Math.max(cols*rows,Math.ceil((maxSlot+2)/cols)*cols);
 }
 function draw(){
  grid.replaceChildren();
  const n=cellsCount();
  for(let i=0;i<n;i++){
   const cell=document.createElement('div');cell.className='jm-cell';cell.dataset.slot=i;grid.append(cell);
   const note=notes.find(x=>x.slot===i);
   if(note)cell.append(noteEl(note));
  }
 }
 function noteEl(note){
  const c=color(note.color);
  const el=document.createElement('div');el.className='jm-note';el.style.background=c.bg;el.style.setProperty('--edge',c.edge);
  el.style.setProperty('--rot',((note.id.charCodeAt(note.id.length-1)%5)-2)*0.7+'deg');
  el.innerHTML='<i class="jm-pin"></i><div class="jm-body"></div>';el.querySelector('.jm-body').innerHTML=note.html||'<span style="opacity:.45">(빈 메모)</span>';
  el.title=textOf(note.html).slice(0,120);
  dragable(el,()=>({note,from:'board'}),()=>openBig(note));
  return el;
 }
 function openBig(note){
  const m=document.createElement('div');m.className='jm-modal';
  const close=()=>{m.remove();draw()};
  const w=editor(note,{big:true,onClose:close,onDelete:()=>{if(!confirm('이 메모를 삭제할까요?'))return;notes=notes.filter(x=>x!==note);save();close()}});
  m.append(w);m.addEventListener('pointerdown',e=>{if(e.target===m)close()});
  document.addEventListener('keydown',function k(e){if(e.key==='Escape'){close();document.removeEventListener('keydown',k)}});
  document.body.append(m);
 }
 function newMemo(){
  if(win){win.remove();win=null}
  winNote={id:'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),color:'yellow',html:'',slot:-1,updated:Date.now()};
  const stick=slot=>{if(!textOf(winNote.html).trim()&&!confirm('빈 메모를 붙일까요?'))return;winNote.slot=slot??nextSlot();notes.push(winNote);save();win.remove();win=null;winNote=null;draw()};
  win=editor(winNote,{onStick:()=>stick(),onClose:()=>{if(textOf(winNote.html).trim()&&!confirm('붙이지 않은 메모를 버릴까요?'))return;win.remove();win=null;winNote=null}});
  board.append(win);
  const r=board.getBoundingClientRect();win.style.left=Math.max(10,(r.width-win.offsetWidth)/2)+'px';win.style.top='70px';
  const head=win.querySelector('.jm-win-head');
  head.addEventListener('dblclick',e=>{if(e.target.closest('button'))return;stick()});
  // 메모창 끌기: 칸 위에 놓으면 그 칸에 붙임
  head.addEventListener('pointerdown',e=>{
   if(e.target.closest('button'))return;e.preventDefault();head.setPointerCapture(e.pointerId);
   const br=board.getBoundingClientRect(),wr=win.getBoundingClientRect(),dx=e.clientX-wr.left,dy=e.clientY-wr.top;let hot=null,moved=false;
   const move=ev=>{moved=true;win.style.left=Math.min(br.width-60,Math.max(-wr.width+80,ev.clientX-br.left-dx))+'px';win.style.top=Math.min(br.height-40,Math.max(0,ev.clientY-br.top-dy))+'px';
    win.style.pointerEvents='none';const t=document.elementFromPoint(ev.clientX,ev.clientY)?.closest?.('.jm-cell');win.style.pointerEvents='';
    if(hot&&hot!==t)hot.classList.remove('hot');hot=t&&!t.querySelector('.jm-note')?t:null;hot?.classList.add('hot')};
   const up=()=>{head.removeEventListener('pointermove',move);head.removeEventListener('pointerup',up);head.removeEventListener('pointercancel',up);if(hot){hot.classList.remove('hot');if(moved)stick(Number(hot.dataset.slot))}};
   head.addEventListener('pointermove',move);head.addEventListener('pointerup',up);head.addEventListener('pointercancel',up);
  });
 }
 // 붙인 메모 끌어서 칸 옮기기 (마우스·터치 공통), 짧게 누르면 크게 열기
 function dragable(el,get,onTap){
  el.addEventListener('pointerdown',e=>{
   if(e.button>0)return;const sx=e.clientX,sy=e.clientY,{note}=get();let ghost=null,hot=null;
   const move=ev=>{
    if(!ghost&&Math.hypot(ev.clientX-sx,ev.clientY-sy)<8)return;
    if(!ghost){const r=el.getBoundingClientRect();ghost=el.cloneNode(true);ghost.classList.add('jm-ghost');ghost.style.width=r.width+'px';ghost.style.height=r.height+'px';document.body.append(ghost);el.classList.add('dragging');ghost._dx=sx-r.left;ghost._dy=sy-r.top}
    ghost.style.left=ev.clientX-ghost._dx+'px';ghost.style.top=ev.clientY-ghost._dy+'px';
    const t=document.elementFromPoint(ev.clientX,ev.clientY)?.closest?.('.jm-cell');if(hot&&hot!==t)hot.classList.remove('hot');hot=t&&grid.contains(t)?t:null;hot?.classList.add('hot');
   };
   const up=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);
    if(!ghost){onTap();return}
    ghost.remove();el.classList.remove('dragging');
    if(hot){hot.classList.remove('hot');const to=Number(hot.dataset.slot);const other=notes.find(x=>x.slot===to&&x!==note);if(other)other.slot=note.slot;note.slot=to;save()}
    draw();
   };
   window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
  });
 }
 board.querySelector('.jm-new').onclick=newMemo;
 const ro=new ResizeObserver(()=>{if(!grid.querySelector('.jm-note.dragging'))draw()});ro.observe(grid);
 grid.innerHTML='<p style="grid-column:1/-1;font-size:18px;color:#6b5d3c">메모를 불러오는 중…</p>';
 (loaded?Promise.resolve():load()).then(draw);
 return {destroy(){ro.disconnect();board.remove()},reload:()=>load().then(draw)};
}
window.JinilMemo={mount,reset(){loaded=false;notes=[];recId=null}};
})();
