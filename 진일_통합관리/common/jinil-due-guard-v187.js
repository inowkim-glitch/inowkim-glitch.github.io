/* 진일 V1.8.7: 납품예정일·납기 날짜는 오늘 이전을 고를 수 없게 합니다(지난 날짜 방지).
   조회 기간 같은 검색용 날짜 칸은 건드리지 않습니다. */
(function(){
"use strict";
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const isDue=el=>{if(!(el instanceof HTMLInputElement)||el.type!=='date')return false;const t=(el.getAttribute('aria-label')||'')+' '+(el.closest('label')?.textContent||'')+' '+(el.id||'');return /납품|납기|due/i.test(t)&&!/조회|시작|종료|검색/.test(t)};
const arm=el=>{if(isDue(el))el.min=today()};
const scan=root=>{if(root.querySelectorAll)root.querySelectorAll('input[type=date]').forEach(arm)};
document.addEventListener('focusin',e=>arm(e.target),true);
document.addEventListener('pointerdown',()=>scan(document),true);
document.addEventListener('change',e=>{const el=e.target;if(!isDue(el)||!el.value)return;if(el.value<today()){el.value='';el.dispatchEvent(new Event('input',{bubbles:true}));try{(window.jinilNoticeModal||alert)('납품예정일은 오늘 이후 날짜만 선택할 수 있습니다.')}catch{alert('납품예정일은 오늘 이후 날짜만 선택할 수 있습니다.')}e.stopImmediatePropagation()}},true);
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1){arm(n);scan(n)}}).observe(document.documentElement,{childList:true,subtree:true});
scan(document);
})();
