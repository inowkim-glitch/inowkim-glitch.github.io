import {createClient} from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

/** 발주 송부 알림: 웹 브라우저(Web Push) + 안드로이드 태블릿 앱(FCM). V1.8.7 */
const response=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json"}});

// ---- FCM(안드로이드 앱) : 서비스 계정 JSON을 비밀값 FCM_SERVICE_ACCOUNT 에 넣으면 동작 ----
let fcmCache:{token:string,exp:number,project:string}|null=null;
const b64url=(buf:ArrayBuffer|Uint8Array|string)=>{const bytes=typeof buf==="string"?new TextEncoder().encode(buf):new Uint8Array(buf as ArrayBuffer);let s="";for(const b of bytes)s+=String.fromCharCode(b);return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")};
async function fcmAccess():Promise<{token:string,project:string}|null>{
 const raw=Deno.env.get("FCM_SERVICE_ACCOUNT");if(!raw)return null;
 if(fcmCache&&fcmCache.exp>Date.now()+60000)return fcmCache;
 const sa=JSON.parse(raw);
 const now=Math.floor(Date.now()/1000);
 const head=b64url(JSON.stringify({alg:"RS256",typ:"JWT"}));
 const claim=b64url(JSON.stringify({iss:sa.client_email,scope:"https://www.googleapis.com/auth/firebase.messaging",aud:"https://oauth2.googleapis.com/token",iat:now,exp:now+3600}));
 const pem=String(sa.private_key).replace(/-----[^-]+-----/g,"").replace(/\s+/g,"");
 const der=Uint8Array.from(atob(pem),c=>c.charCodeAt(0));
 const key=await crypto.subtle.importKey("pkcs8",der,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
 const sig=await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,new TextEncoder().encode(head+"."+claim));
 const jwt=head+"."+claim+"."+b64url(sig);
 const res=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion="+jwt});
 const j=await res.json();if(!res.ok||!j.access_token)throw new Error("FCM 인증 실패");
 fcmCache={token:j.access_token,exp:Date.now()+(Number(j.expires_in)||3600)*1000,project:sa.project_id};
 return fcmCache;
}
async function sendFcm(token:string,msg:{title:string,body:string,department?:string},id:string):Promise<number>{
 const auth=await fcmAccess();if(!auth)return 503;
 const res=await fetch(`https://fcm.googleapis.com/v1/projects/${auth.project}/messages:send`,{method:"POST",headers:{"Authorization":"Bearer "+auth.token,"Content-Type":"application/json"},
  body:JSON.stringify({message:{token,notification:{title:msg.title,body:msg.body},data:{dispatch_id:id,department:String(msg.department||"")},android:{priority:"HIGH",notification:{channel_id:"jinil_orders",sound:"default",tag:"jinil-order-"+id}}}})});
 return res.status;
}

Deno.serve(async req=>{
 if(req.method!=="POST")return response({error:"POST only"},405);
 const expected=Deno.env.get("WEBHOOK_SECRET");
 if(!expected||req.headers.get("x-webhook-secret")!==expected)return response({error:"Unauthorized"},401);
 try{
  const payload=await req.json();
  if(payload?.type!=="INSERT"||payload?.table!=="jinil_dispatches"||payload?.schema!=="public")return response({skipped:true});
  const id=String(payload?.record?.id||"");
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return response({error:"Invalid dispatch ID"},400);
  const url=Deno.env.get("SUPABASE_URL");
  const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const pub=Deno.env.get("VAPID_PUBLIC_KEY");
  const priv=Deno.env.get("VAPID_PRIVATE_KEY");
  const contact=Deno.env.get("VAPID_CONTACT_EMAIL");
  if(!url||!service)return response({error:"Push server configuration missing"},503);
  const db=createClient(url,service);
  const {data:notices,error:nErr}=await db.from("jinil_notifications").select("user_id,department,title,body").eq("dispatch_id",id);
  if(nErr)throw nErr;
  if(!notices?.length)return response({skipped:true,reason:"No recipients"});
  const userIds=[...new Set(notices.map(n=>n.user_id))];
  const {data:devices,error:sErr}=await db.from("push_subscriptions").select("id,user_id,subscription").in("user_id",userIds);
  if(sErr)throw sErr;
  const webReady=!!(pub&&priv&&contact);
  if(webReady)webpush.setVapidDetails("mailto:"+contact,pub!,priv!);
  let sent=0,failed=0,skipped=0;
  for(const device of devices||[]){
   const message=notices.find(n=>n.user_id===device.user_id);
   if(!message)continue;
   const sub=device.subscription as {type?:string,token?:string};
   try{
    if(sub?.type==="fcm"){
     const status=await sendFcm(String(sub.token||""),{title:message.title||"진일 통합관리",body:message.body||"발주가 들어왔습니다",department:message.department},id);
     if(status===200){sent++}else if(status===503){skipped++}else{failed++;if(status===404||status===400)await db.from("push_subscriptions").delete().eq("id",device.id)}
     continue;
    }
    if(!webReady){skipped++;continue}
    await webpush.sendNotification(device.subscription,JSON.stringify({
      title:message.title||"진일 통합관리",
      body:message.body||"발주가 들어왔습니다",
      department:message.department,
      dispatch_id:id,
      tag:"jinil-order-"+id
    }));
    sent++;
   }catch(err){
    failed++;
    const status=(err as {statusCode?:number}).statusCode;
    if(status===404||status===410)await db.from("push_subscriptions").delete().eq("id",device.id);
    console.error("push delivery error",status);
   }
  }
  return response({ok:true,dispatch_id:id,sent,failed,skipped});
 }catch(err){
  console.error("Order push handler failed",err);
  return response({error:"Dispatch notification error"},500);
 }
});
