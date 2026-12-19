/* 진일 통합관리 V1.8.7 - 부서별 백업
 * 총무부(·슈퍼관리자): 서버의 전체 업무 자료를 이 컴퓨터에 백업
 * 생산부·테프론부·가공부: 자기 부서가 받은 발주와 자기 재고만 이 컴퓨터에 백업
 * 파일: JSON(전체 원본) + CSV(엑셀에서 바로 열리는 발주 목록)
 * '자동 백업 폴더'를 지정하면 하루 한 번 로그인할 때 그 폴더에 자동 저장합니다(크롬/엣지).
 */
(function(){
'use strict';
const LAST='jinil-backup-last-v187',DB='jinil-backup-v187',STORE='h';
const STATUS={working:'대기',checked:'확인',done:'완료',cancelled:'취소'};
const today=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())};
const stamp=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return today()+'_'+p(d.getHours())+p(d.getMinutes())};
const info=()=>window.JinilSync?.info?.()||{};
const deptName=()=>{const i=info();return i.role==='super_admin'?'전체(관리자)':(i.dept==='총무부'?'전체(총무부)':(i.dept||'미지정'))};
const isAll=()=>{const i=info();return i.role==='super_admin'||i.dept==='총무부'};

function idb(){return new Promise((res,rej)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function getDir(){try{const db=await idb();return await new Promise(res=>{const q=db.transaction(STORE).objectStore(STORE).get('dir');q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null)})}catch{return null}}
async function setDir(h){const db=await idb();await new Promise((res,rej)=>{const t=db.transaction(STORE,'readwrite');t.objectStore(STORE).put(h,'dir');t.oncomplete=res;t.onerror=()=>rej(t.error)})}

async function collect(){
 const {client,dept}=info();
 if(!client)throw Error('로그인 후 백업할 수 있습니다.');
 const rows=[];
 for(let from=0;;from+=500){
  const {data,error}=await client.from('jinil_app_records').select('key,kind,dept,state,payload,updated_at').order('key').range(from,from+499);
  if(error)throw error;rows.push(...(data||[]));if(!data||data.length<500)break;
 }
 const mine=isAll()?rows:rows.filter(r=>(r.kind==='order'&&r.dept===dept)||(r.kind==='stock'&&r.dept===dept));
 return {program:'진일 통합관리 V1.8.7',scope:deptName(),created_at:new Date().toISOString(),count:mine.length,records:mine};
}
function csv(backup){
 const head=['발주번호','업체명','받는 부서','발송','상태','작성일','납기일','품목','수량','메모'];
 const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
 const lines=[head.map(q).join(',')];
 for(const r of backup.records){
  if(r.kind!=='order')continue;const o=r.payload?.o||{};
  lines.push([o.orderNo,o.company,r.dept,r.state==='sent'?'송부':'미발송',STATUS[o.status]||o.status,(o.createdISO||'').slice(0,10),o.dueDate,(o.items||[]).map(i=>[i.name,i.spec].filter(Boolean).join(' ')).join(' / '),o.quantity,o.memo].map(q).join(','));
 }
 return '\ufeff'+lines.join('\r\n');
}
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
async function writeTo(dir,name,text){const f=await dir.getFileHandle(name,{create:true});const w=await f.createWritable();await w.write(text);await w.close()}
async function run(toFolder){
 const b=await collect();
 const base='진일_백업_'+deptName().replace(/[()]/g,'')+'_'+stamp();
 const json=JSON.stringify(b,null,1),table=csv(b);
 let where='다운로드 폴더';
 if(toFolder){
  const dir=await getDir();
  if(dir&&(await dir.queryPermission?.({mode:'readwrite'}))==='granted'){await writeTo(dir,base+'.json',json);await writeTo(dir,base+'_발주목록.csv',table);where='지정한 백업 폴더('+dir.name+')'}
  else return {skipped:true};
 }else{download(base+'.json',json,'application/json');download(base+'_발주목록.csv',table,'text/csv')}
 try{localStorage.setItem(LAST,JSON.stringify({at:new Date().toISOString(),where,count:b.count,scope:b.scope}))}catch{}
 return {count:b.count,where};
}
function lastText(){try{const l=JSON.parse(localStorage.getItem(LAST)||'null');if(!l)return '아직 백업한 적이 없습니다.';return '마지막 백업: '+new Date(l.at).toLocaleString('ko-KR')+' · '+l.count+'건 · '+l.where}catch{return ''}}
function css(){
 if(document.getElementById('jv187-backup-css'))return;
 const st=document.createElement('style');st.id='jv187-backup-css';
 st.textContent='#jv187-backup{width:min(640px,94vw);border:0;border-radius:20px;padding:30px;font-family:"Pretendard","Noto Sans KR",sans-serif;color:#1f3328;box-shadow:0 30px 90px #0005}#jv187-backup::backdrop{background:#10201aaa}#jv187-backup h2{margin:0 0 8px;font-size:28px}#jv187-backup p{font-size:17px;line-height:1.55;color:#40594a;margin:8px 0}#jv187-backup .row{display:grid;gap:12px;margin-top:18px}#jv187-backup button{min-height:64px;border-radius:14px;border:2px solid #26483d;background:#fff;color:#26483d;font:800 21px inherit;cursor:pointer}#jv187-backup button.main{background:#26483d;color:#fff}#jv187-backup .st{font-size:16px;font-weight:700;color:#26483d;min-height:22px}';
 document.head.append(st);
}
async function open(){
 css();
 let d=document.getElementById('jv187-backup');
 if(!d){d=document.createElement('dialog');d.id='jv187-backup';document.body.append(d)}
 const folder=await getDir();
 d.innerHTML='<h2>자료 백업 · '+deptName()+'</h2><p>'+(isAll()?'서버에 있는 모든 부서의 발주·재고·소재·업체 자료를 이 컴퓨터에 저장합니다.':'우리 부서가 받은 발주와 우리 부서 재고만 이 컴퓨터에 저장합니다.')+'</p><p>원본 파일(JSON)과 엑셀에서 열리는 발주 목록(CSV) 두 개가 저장됩니다.</p><p class="st" id="jv187-bk-st"></p><div class="row"><button type="button" class="main" id="jv187-bk-now">지금 백업하기</button><button type="button" id="jv187-bk-dir">'+(folder?'자동 백업 폴더 바꾸기 (현재: '+folder.name+')':'자동 백업 폴더 지정 (하루 한 번 자동 저장)')+'</button><button type="button" id="jv187-bk-close">닫기</button></div>';
 const st=d.querySelector('#jv187-bk-st');st.textContent=lastText();
 d.querySelector('#jv187-bk-close').onclick=()=>d.close();
 d.querySelector('#jv187-bk-now').onclick=async()=>{st.textContent='백업 중…';try{const dir=await getDir();let r=dir?await run(true):null;if(!r||r.skipped)r=await run(false);st.textContent='백업 완료 · '+r.count+'건 · '+r.where}catch(e){st.textContent='백업 실패: '+(e.message||e)}};
 d.querySelector('#jv187-bk-dir').onclick=async()=>{
  if(!window.showDirectoryPicker){st.textContent='이 브라우저는 폴더 지정을 지원하지 않습니다. [지금 백업하기]를 사용하세요.';return}
  try{const h=await window.showDirectoryPicker({mode:'readwrite',id:'jinil-backup'});await setDir(h);st.textContent='자동 백업 폴더: '+h.name+' · 지금 한 번 백업합니다…';const r=await run(true);st.textContent=r.skipped?'폴더 권한을 확인하세요.':'백업 완료 · '+r.count+'건 · '+r.where}catch(e){if(e?.name!=='AbortError')st.textContent='폴더 지정 실패: '+(e.message||e)}
 };
 if(!d.open)d.showModal();
}
async function auto(){
 try{
  const l=JSON.parse(localStorage.getItem(LAST)||'null');
  if(l&&String(l.at).slice(0,10)===new Date().toISOString().slice(0,10))return;
  const dir=await getDir();if(!dir)return;
  const r=await run(true);
  if(!r.skipped)console.info('[진일] 자동 백업 완료',r);
 }catch(e){console.warn('[진일] 자동 백업 실패',e)}
}
// 관리자: 선택한 회원(부서)의 자료만 이 컴퓨터에 백업 (총무부 회원은 전체 자료)
async function runFor(dept,email){
 const i=info();if(i.role!=='super_admin')throw Error('관리자만 사용할 수 있습니다.');
 const all=await collect();
 const recs=dept==='총무부'?all.records:all.records.filter(r=>(r.kind==='order'&&r.dept===dept)||(r.kind==='stock'&&r.dept===dept));
 const b={program:all.program,scope:dept+(email?' · '+email:''),created_at:new Date().toISOString(),count:recs.length,records:recs};
 const safe=String(email||'').replace(/[^a-zA-Z0-9._-]/g,'_');
 const base='진일_백업_'+dept+(safe?'_'+safe:'')+'_'+stamp();
 download(base+'.json',JSON.stringify(b,null,1),'application/json');download(base+'_발주목록.csv',csv(b),'text/csv');
 return {count:b.count,where:'다운로드 폴더'};
}
window.JinilBackup={open,auto,run,runFor};
})();
