import { error, isAdmin, json } from "../_lib/security.js";

export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env.PHOTO_ADMIN_PASSWORD))) return error("관리자 비밀번호를 확인해주세요.", 401);
  const page = Number(new URL(request.url).searchParams.get("page") || "1");
  if (!Number.isSafeInteger(page) || page < 1) return error("페이지 번호를 확인해주세요.", 400);
  const rows = await env.DB.prepare("SELECT id, name, phone, space, message, created_at AS createdAt, email_sent AS emailSent FROM inquiries ORDER BY created_at DESC, id DESC LIMIT 26 OFFSET ?")
    .bind((page - 1) * 25).all();
  const entries = rows.results.slice(0, 25).map((row) => ({ ...row, emailSent: Boolean(row.emailSent) }));
  return json({ entries, hasMore: rows.results.length > 25 });
}

