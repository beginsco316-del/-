import { error, json, isAdmin } from "../_lib/security.js";

export async function onRequestPost({ request, env }) {
  if (!(await isAdmin(request, env.PHOTO_ADMIN_PASSWORD))) return error("관리자 비밀번호를 확인해주세요.", 401);
  return json({ signedIn: true });
}

