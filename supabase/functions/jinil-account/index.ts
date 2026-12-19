// 진일 통합관리 계정 함수
// - request : 로그인 화면의 '비밀번호 변경 요청' (누구나, 결과는 항상 같은 안내)
// - reset   : 관리자가 승인한 요청(24시간 이내, 1회)으로 새 비밀번호 설정
// - admin_set_password : 슈퍼관리자가 회원 비밀번호를 직접 변경
import { createClient } from "npm:@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const okPw = (p: string) => typeof p === "string" && p.length >= 8 && p.length <= 72;
async function findUser(email: string) {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const u = data.users.find((x) => (x.email || "").toLowerCase() === email);
    if (u) return u;
    if (data.users.length < 200) return null;
  }
  return null;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json(405, { error: "POST만 가능합니다." });
  let b: Record<string, string> = {};
  try { b = await req.json(); } catch { return json(400, { error: "요청 형식이 올바르지 않습니다." }); }
  const action = String(b.action || "");
  try {
    if (action === "request") {
      const email = String(b.email || "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { error: "이메일 형식을 확인하세요." });
      const u = await findUser(email);
      if (u) {
        const { data: open } = await admin.from("jinil_password_requests").select("id").eq("user_id", u.id).in("status", ["requested", "approved"]).gte("requested_at", new Date(Date.now() - 864e5).toISOString()).limit(1);
        if (!open?.length) await admin.from("jinil_password_requests").insert({ email, user_id: u.id });
      }
      return json(200, { ok: true, message: "요청되었습니다. 관리자가 승인하면 새 비밀번호를 설정할 수 있습니다." });
    }
    if (action === "reset") {
      const email = String(b.email || "").trim().toLowerCase();
      const pw = String(b.password || "");
      if (!okPw(pw)) return json(400, { error: "비밀번호는 8자 이상이어야 합니다." });
      const { data: rows } = await admin.from("jinil_password_requests").select("id,user_id").ilike("email", email).eq("status", "approved").gte("approved_at", new Date(Date.now() - 864e5).toISOString()).order("approved_at", { ascending: false }).limit(1);
      const r = rows?.[0];
      if (!r?.user_id) return json(403, { error: "관리자 승인 후에 변경할 수 있습니다. (승인은 24시간 동안 1회 사용 가능)" });
      const { error } = await admin.auth.admin.updateUserById(r.user_id, { password: pw });
      if (error) { console.error("reset failed", error.message); return json(500, { error: "비밀번호 변경에 실패했습니다." }); }
      await admin.from("jinil_password_requests").update({ status: "used", used_at: new Date().toISOString() }).eq("id", r.id);
      return json(200, { ok: true });
    }
    if (action === "admin_set_password") {
      const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
      const { data: me } = await admin.auth.getUser(token);
      if (!me?.user) return json(401, { error: "로그인이 필요합니다." });
      const { data: prof } = await admin.from("profiles").select("role").eq("id", me.user.id).single();
      if (prof?.role !== "super_admin") return json(403, { error: "슈퍼관리자만 할 수 있습니다." });
      const uid = String(b.user_id || ""), pw = String(b.password || "");
      if (!/^[0-9a-f-]{36}$/i.test(uid)) return json(400, { error: "회원을 선택하세요." });
      if (!okPw(pw)) return json(400, { error: "비밀번호는 8자 이상이어야 합니다." });
      const { error } = await admin.auth.admin.updateUserById(uid, { password: pw });
      if (error) { console.error("admin set failed", error.message); return json(500, { error: "비밀번호 변경에 실패했습니다." }); }
      return json(200, { ok: true });
    }
    return json(400, { error: "알 수 없는 요청입니다." });
  } catch (e) { console.error("account fn", String(e)); return json(500, { error: "서버 오류가 발생했습니다." }); }
});
