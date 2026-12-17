/* 진일 통합관리 V1.8.7 - 안드로이드 태블릿 앱 연결
 * 앱(Capacitor) 안에서 열렸을 때만 동작합니다. 웹 브라우저에서는 아무 일도 하지 않습니다.
 * - 휴대폰 알림(FCM): 로그인하면 이 기기를 알림 받을 기기로 서버에 등록
 * - 알림을 누르면 앱이 열리고 화면을 새로 불러옵니다
 * - 손글씨 인식(JinilInk 플러그인)은 재고 입력창에서 바로 사용됩니다
 */
(function(){
'use strict';
const cap=()=>window.Capacitor;
const isApp=()=>!!(cap()?.isNativePlatform?.());
let client=null,user=null,token=null,listening=false;
async function saveToken(){
 if(!client||!user||!token)return;
 const endpoint='fcm:'+token;
 try{
  await client.from('push_subscriptions').delete().eq('user_id',user.id).eq('endpoint',endpoint);
  const {error}=await client.from('push_subscriptions').insert({user_id:user.id,endpoint,subscription:{type:'fcm',token,platform:'android'},updated_at:new Date().toISOString()});
  if(error)console.warn('[진일 앱] 알림 기기 등록 실패',error.message);
 }catch(e){console.warn('[진일 앱] 알림 기기 등록 실패',e)}
}
async function start(opts){
 if(!isApp())return;
 client=opts.client;user=opts.user;
 document.documentElement.classList.add('jinil-app');
 const Push=cap().Plugins?.PushNotifications;
 if(!Push){console.warn('[진일 앱] 알림 플러그인이 없습니다.');return}
 try{
  if(!listening){
   listening=true;
   Push.addListener('registration',t=>{token=t.value;saveToken()});
   Push.addListener('registrationError',e=>console.warn('[진일 앱] 알림 등록 오류',e));
   Push.addListener('pushNotificationReceived',n=>{try{window.JinilSync?.syncNow?.()}catch{}});
   Push.addListener('pushNotificationActionPerformed',()=>{try{window.JinilSync?.syncNow?.()}catch{}});
  }
  let perm=await Push.checkPermissions();
  if(perm.receive!=='granted')perm=await Push.requestPermissions();
  if(perm.receive==='granted')await Push.register();
  if(token)saveToken();
 }catch(e){console.warn('[진일 앱] 알림 설정 실패',e)}
}
async function stop(){
 if(!isApp()||!client||!user||!token){client=null;user=null;return}
 try{await client.from('push_subscriptions').delete().eq('user_id',user.id).eq('endpoint','fcm:'+token)}catch{}
 client=null;user=null;
}
window.JinilApp={start,stop,isApp};
})();
