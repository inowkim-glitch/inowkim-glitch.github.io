// 진일 통합관리 회원가입: 확인 메일 없이 바로 로그인 가능한 계정을 만듭니다.
// 부서는 '미지정'으로 시작하고, 슈퍼관리자가 승인해야 부서 화면이 열립니다(가입 트리거가 profiles 생성).
import { createClient } from "npm:@supabase/supabase-js@2";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const DEPTS = ["총무부", "생산부", "테프론부", "가공부"];
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json(405, { error: "POST만 가능합니다." });
  let b: { email?: string; password?: string; department?: string };
  try { b = await req.json(); } catch { return json(400, { error: "요청 형식이 올바르지 않습니다." }); }
  const email = String(b.email || "").trim().toLowerCase();
  const password = String(b.password || "");
  const department = String(b.department || "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return json(400, { error: "이메일 형식을 확인하세요." });
  if (password.length < 8 || password.length > 72) return json(400, { error: "비밀번호는 8자 이상이어야 합니다." });
  if (!DEPTS.includes(department)) return json(400, { error: "소속 부서를 선택하세요." });
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { department } });
  if (error) {
    const m = String(error.message || "");
    if (/already|registered|exists/i.test(m)) return json(409, { error: "이미 가입된 이메일입니다. 로그인하세요.", code: "exists" });
    console.error("signup failed", m);
    return json(500, { error: "가입 처리 중 오류가 발생했습니다." });
  }
  return json(200, { ok: true, id: data.user?.id });
});
