/* 진일 통합관리 V1.8.7 - 서버 실시간 저장 연결
 * 화면과 기능은 그대로 두고, 브라우저에 저장하던 업무 데이터를 Supabase(jinil_app_records)에 저장/동기화합니다.
 * - 발주: 한 건씩 저장(order:<원본키>:<id>), 미발송은 총무부·관리자만, 송부되면 수신 부서에 실시간 표시
 * - 재고/소재발주/업체·소재 목록/관리자 블록 설정: 항목별 저장
 * - 저장은 입력 직후 자동(0.3초), 실시간 수신 + 60초마다 재확인, 끊기면 자동 재시도
 */
(function(){
'use strict';
const T='jinil_app_records';
const TD='jinil-interim-workspace-test-v1',V62='jinil-v62-requests';
const KV=['jinil-vendors-v1','jinil-order-dropdowns-v1','jinil-plastic-materials-v1','jinil-plastic-material-memos-v18','jinil-plastic-specs-v1'];
const ADMIN=['jinil-dashboard-guide-v1','jinil-detail-custom-blocks-v1','jinil-detail-layouts-v1','jinil-custom-types-v1'];
const KEY_DEPT={general:'총무부',mc:'생산부',teflon:'테프론부',process:'가공부'};
const CANON={MC:'생산부',mc:'생산부','생산부':'생산부','생산동':'생산부',teflon:'테프론부','테프론부':'테프론부','테프론동':'테프론부',process:'가공부','가공부':'가공부','가공동':'가공부',general:'총무부','총무부':'총무부','본사 총무':'총무부'};
const canon=d=>CANON[d]||null;
const isStock=k=>typeof k==='string'&&k.startsWith('jinil-stock-v2-');
const synced=k=>k===TD||k===V62||isStock(k)||KV.includes(k)||ADMIN.includes(k);
const ls=window.localStorage,rawSet=Storage.prototype.setItem,rawRemove=Storage.prototype.removeItem;
let sb=null,me=null,role='',dept=null,active=false,server=new Map(),timer=0,pollTimer=0,refreshTimer=0,chan=null,chain=Promise.resolve(),lastError='',online=true;

/* ---------- 상태 표시(로딩/저장/오류) ---------- */
let pill=null,overlay=null,busyTimer=0;
function ensureUI(){
 if(pill)return;
 const st=document.createElement('style');
 st.textContent='#jv187-sync{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:30000;pointer-events:none;background:#26483d;color:#fff;border-radius:999px;padding:8px 18px;font:700 15px/1.3 "Pretendard","Noto Sans KR",sans-serif;box-shadow:0 6px 24px #0003;display:none;align-items:center;gap:10px}#jv187-sync.show{display:flex}#jv187-sync.err{background:#a3352f}#jv187-sync i{width:14px;height:14px;border:3px solid #ffffff55;border-top-color:#fff;border-radius:50%;animation:jv187spin .8s linear infinite}#jv187-sync.err i{display:none}@keyframes jv187spin{to{transform:rotate(360deg)}}#jv187-loading{position:fixed;inset:0;z-index:29999;background:#f3f5f1e6;display:none;align-items:center;justify-content:center;flex-direction:column;gap:18px;font:800 22px "Pretendard","Noto Sans KR",sans-serif;color:#26483d}#jv187-loading.show{display:flex}#jv187-loading i{width:46px;height:46px;border:6px solid #26483d33;border-top-color:#26483d;border-radius:50%;animation:jv187spin .9s linear infinite}';
 document.head.append(st);
 pill=document.createElement('div');pill.id='jv187-sync';pill.setAttribute('role','status');pill.innerHTML='<i></i><span></span>';
 overlay=document.createElement('div');overlay.id='jv187-loading';overlay.innerHTML='<i></i><span>서버에서 불러오는 중…</span>';
 document.body.append(pill,overlay);
}
function busy(text){ensureUI();clearTimeout(busyTimer);busyTimer=setTimeout(()=>{if(lastError)return;pill.classList.remove('err');pill.querySelector('span').textContent=text;pill.classList.add('show')},400)}
function idle(){clearTimeout(busyTimer);if(pill&&!lastError)pill.classList.remove('show')}
function fail(text){ensureUI();lastError=text;pill.classList.add('err','show');pill.querySelector('span').textContent=text}
function okay(){if(lastError){lastError='';if(pill){pill.classList.remove('err','show')}}}
function loading(on){ensureUI();overlay.classList.toggle('show',!!on)}

/* ---------- 권한(화면 보조용, 실제 권한은 서버 RLS) ---------- */
const isGA=()=>role==='super_admin'||dept==='총무부';
function canWrite(r,exists){
 if(r.kind==='admin')return role==='super_admin';
 if(isGA())return true;
 if(r.kind==='order')return exists&&r.dept===dept&&r.state==='sent';
 if(r.kind==='stock')return r.dept===dept;
 if(r.kind==='v62')return !!dept;
 return false;
}

/* ---------- 브라우저 저장값 → 서버 행 ---------- */
function parse(k){try{return JSON.parse(ls.getItem(k))}catch{return null}}
function localRows(){
 const out=new Map();
 const td=parse(TD);
 if(td&&typeof td==='object')for(const [src,e] of Object.entries(td)){
  if(!e||typeof e!=='object')continue;
  (Array.isArray(e.orders)?e.orders:[]).forEach((o,pos)=>{
   if(!o||o.id==null)return;
   const d=canon(o.department)||KEY_DEPT[src]||null;
   out.set('order:'+src+':'+o.id,{kind:'order',dept:d,state:o.dispatchState==='pending'?'pending':'sent',payload:{src,pos,o}});
  });
  if(Array.isArray(e.stock))out.set('tdstock:'+src,{kind:'stock',dept:KEY_DEPT[src]||null,state:null,payload:{src,stock:e.stock}});
 }
 const v=parse(V62);
 if(Array.isArray(v))v.forEach((r,pos)=>{if(r&&r.id!=null)out.set('v62:'+r.id,{kind:'v62',dept:null,state:null,payload:{pos,r}})});
 for(let i=0;i<ls.length;i++){
  const k=ls.key(i);
  if(isStock(k))out.set('stock:'+k,{kind:'stock',dept:canon(k.slice('jinil-stock-v2-'.length))||null,state:null,payload:{s:ls.getItem(k)}});
  else if(KV.includes(k))out.set('kv:'+k,{kind:'kv',dept:null,state:null,payload:{s:ls.getItem(k)}});
  else if(ADMIN.includes(k))out.set('admin:'+k,{kind:'admin',dept:null,state:null,payload:{s:ls.getItem(k)}});
 }
 return out;
}
// 서버(jsonb)는 키 순서를 바꿔 돌려주므로, 키를 정렬해서 비교합니다(안 그러면 매번 '바뀜'으로 보여 저장이 끝없이 반복되고, 방금 바꾼 값이 되돌려질 수 있음).
const stable=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.keys(x).sort().reduce((o,key)=>(o[key]=x[key],o),{}):x);
const meta=r=>({kind:r.kind,dept:r.dept??null,state:r.state??null,payload:r.payload,j:stable(r.payload)});
let dirty=0;

/* ---------- 서버 행 → 브라우저 저장값 ---------- */
function rebuildLocal(){
 const oldTD=ls.getItem(TD);
 const td={},v62=[],plain=new Map();
 for(const [k,s] of server){
  if(s.kind==='order'){const p=s.payload||{};if(!p.o)continue;(td[p.src]??={orders:[],stock:Array(10).fill('')}).orders.push([p.pos??0,p.o])}
  else if(k.startsWith('tdstock:')){const p=s.payload||{};(td[p.src]??={orders:[],stock:Array(10).fill('')}).stock=Array.isArray(p.stock)?p.stock:Array(10).fill('')}
  else if(s.kind==='v62'){const p=s.payload||{};if(p.r)v62.push([p.pos??0,p.r])}
  else{const name=k.slice(k.indexOf(':')+1);if(typeof s.payload?.s==='string')plain.set(name,s.payload.s)}
 }
 for(const e of Object.values(td))e.orders=e.orders.sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
 const newTD=JSON.stringify(td);
 rawSet.call(ls,TD,newTD);
 rawSet.call(ls,V62,JSON.stringify(v62.sort((a,b)=>a[0]-b[0]).map(x=>x[1])));
 // 서버에 없는 재고/목록/설정은 이 컴퓨터에서도 비웁니다(서버가 기준). 단, 슈퍼관리자 설정은 먼저 서버로 올린 뒤라 남아 있음.
 const keys=[];for(let i=0;i<ls.length;i++)keys.push(ls.key(i));
 for(const k of keys)if((isStock(k)||KV.includes(k)||ADMIN.includes(k))&&!plain.has(k))rawRemove.call(ls,k);
 for(const [k,val] of plain)if(ls.getItem(k)!==val)rawSet.call(ls,k,val);
 if(oldTD!==newTD){try{window.dispatchEvent(new StorageEvent('storage',{key:TD,oldValue:oldTD,newValue:newTD,storageArea:ls}))}catch{}}
}

/* ---------- 서버 통신 ---------- */
function queue(fn){const run=chain.then(fn,fn);chain=run.catch(()=>{});return run}
async function pullAll(){
 const rows=[];
 for(let from=0;;from+=500){
  const {data,error}=await sb.from(T).select('key,kind,dept,state,payload').order('key').range(from,from+499);
  if(error)throw error;
  rows.push(...(data||[]));
  if(!data||data.length<500)break;
 }
 const next=new Map(rows.map(r=>[r.key,meta(r)]));
 let changed=next.size!==server.size;
 if(!changed)for(const [k,s] of next){const o=server.get(k);if(!o||o.j!==s.j||o.state!==s.state||o.dept!==s.dept){changed=true;break}}
 server=next;
 return changed;
}
async function flush(){
 if(!active)return;
 const want=localRows(),ins=[],upd=[],del=[];let blocked=false;
 for(const [k,r] of want){
  const s=server.get(k),j=stable(r.payload);
  if(!s){if(canWrite(r,false))ins.push({key:k,kind:r.kind,dept:r.dept,state:r.state,payload:r.payload});continue}
  if(s.j===j&&s.state===r.state&&s.dept===r.dept)continue;
  if(!isGA()&&r.kind==='order'){const a=s.payload?.o||{},b=r.payload?.o||{};if(r.state!==s.state||r.dept!==s.dept||a.dispatchState!==b.dispatchState||a.department!==b.department||s.payload?.src!==r.payload?.src){blocked=true;continue}}
  if(canWrite({...r,dept:s.dept,state:isGA()?r.state:s.state},true))upd.push([k,r]);
 }
 if(ls.getItem(TD)!==null&&isGA())for(const k of server.keys())if(k.startsWith('order:')&&!want.has(k))del.push(k);
 if(ls.getItem(V62)!==null&&dept)for(const k of server.keys())if(k.startsWith('v62:')&&!want.has(k))del.push(k);
 if(!ins.length&&!upd.length&&!del.length){if(blocked){rebuildLocal();scheduleRefresh()}return false}
 busy('저장 중…');
 let rejected=blocked;
 try{
  for(let i=0;i<ins.length;i+=50){
   const part=ins.slice(i,i+50);
   const {error}=await sb.from(T).insert(part);
   if(error){if(/permission|policy|row-level/i.test(error.message||'')){rejected=true;continue}throw error}
   part.forEach(r=>server.set(r.key,meta(r)));
  }
  for(const [k,r] of upd){
   const patch=isGA()?{payload:r.payload,dept:r.dept,state:r.state}:{payload:r.payload};
   const {data,error}=await sb.from(T).update(patch).eq('key',k).select('key');
   if(error){if(/permission|policy|row-level|바꿀 수 없|할 수 없/i.test(error.message||'')){rejected=true;continue}throw error}
   if(!data||!data.length){rejected=true;continue}
   const s=server.get(k);server.set(k,meta({kind:s.kind,dept:patch.dept??s.dept,state:patch.state??s.state,payload:r.payload}));
  }
  if(del.length){
   const {error}=await sb.from(T).delete().in('key',del);
   if(error)throw error;
   del.forEach(k=>server.delete(k));
  }
  okay();
 }finally{idle()}
 if(rejected){console.warn('[진일] 권한이 없는 변경은 서버 값으로 되돌립니다.');rebuildLocal();scheduleRefresh()}
 return true;
}
async function sync(){
 if(!active)return;
 try{
  await flush();
  const mark=dirty;
  const changed=await pullAll();
  // 서버를 읽는 동안 이 컴퓨터에서 또 바뀐 것이 있으면 덮어쓰지 않고, 먼저 그 변경을 저장합니다.
  if(dirty!==mark){schedule(50);return}
  if(changed){rebuildLocal();scheduleRefresh()}
  okay();
 }catch(e){
  console.warn('[진일] 동기화 실패',e);
  fail(navigator.onLine===false?'인터넷 연결 끊김 · 다시 연결되면 자동 저장':'서버 저장 실패 · 자동으로 다시 시도합니다');
 }
}
function schedule(ms=300){clearTimeout(timer);timer=setTimeout(()=>queue(sync),ms)}
function scheduleRefresh(){clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>{try{window.jv187ReloadConfig?.();window.jv187Refresh?.()}catch(e){console.warn(e)}},120)}

/* ---------- 브라우저 저장 가로채기 ---------- */
Storage.prototype.setItem=function(k,v){rawSet.call(this,k,v);if(active&&this===ls&&synced(k)){dirty++;schedule()}};
Storage.prototype.removeItem=function(k){rawRemove.call(this,k);if(active&&this===ls&&synced(k)){dirty++;schedule()}};

async function start(opts){
 stop();
 sb=opts.client;me=opts.user;role=opts.role||'';dept=canon(opts.dept)||null;
 if(!sb||!me)return;
 loading(true);
 try{
  await pullAll();
  // 최초 배포: 슈퍼관리자의 블록 설정이 서버에 없으면 이 컴퓨터 설정을 서버로 올립니다(업무 데이터는 올리지 않음).
  if(role==='super_admin'){
   const add=[];
   for(const k of ADMIN){const v=ls.getItem(k);if(v!==null&&!server.has('admin:'+k))add.push({key:'admin:'+k,kind:'admin',dept:null,state:null,payload:{s:v}})}
   if(add.length){const {error}=await sb.from(T).insert(add);if(!error)add.forEach(r=>server.set(r.key,meta(r)))}
  }
  rebuildLocal();
  active=true;
  scheduleRefresh();
  chan=sb.channel('jinil-app-'+me.id+'-'+Math.random().toString(36).slice(2,8))
   .on('postgres_changes',{event:'*',schema:'public',table:T},()=>schedule(250))
   .subscribe(st=>{if(st==='SUBSCRIBED'&&lastError.startsWith('실시간'))okay()});
  pollTimer=setInterval(()=>{if(!document.hidden)queue(sync)},60000);
 }catch(e){
  console.warn('[진일] 서버 불러오기 실패',e);
  fail('서버에서 불러오지 못했습니다 · 새로고침해 주세요');
 }finally{loading(false)}
}
function stop(){
 active=false;clearTimeout(timer);clearInterval(pollTimer);
 if(chan&&sb)sb.removeChannel(chan).catch(()=>{});
 chan=null;
 if(me){ // 다음 사람이 이 컴퓨터에서 이전 회원의 업무 자료를 보지 않도록 비웁니다.
  const keys=[];for(let i=0;i<ls.length;i++)keys.push(ls.key(i));
  for(const k of keys)if(k===TD||k===V62||isStock(k)||KV.includes(k))rawRemove.call(ls,k);
 }
 sb=null;me=null;server=new Map();okay();
}
window.addEventListener('online',()=>schedule(100));
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&active)schedule(100)});
window.addEventListener('beforeunload',e=>{if(active&&lastError){e.preventDefault();e.returnValue=''}});
window.JinilSync={start,stop,syncNow:()=>queue(sync),get active(){return active},info:()=>({client:sb,role,dept,user:me})};
})();
