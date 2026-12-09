import { error, isAdmin, json } from "../_lib/security.js";
import { saveContentToGitHub } from "../_lib/github-sync.js";

function validImage(item) {
  if (!item || typeof item.image !== "string" || item.image.length > 2048) return false;
  const image = item.image.trim();
  return /^https?:\/\//i.test(image) || Boolean(image) && !/^[\\/]{2}|[:\\\x00-\x1f]/.test(image);
}

export async function onRequestGet({ env }) {
  const row = await env.DB.prepare("SELECT content, revision FROM photo_content WHERE id=1").first();
  return json({ content: row ? JSON.parse(row.content) : null, revision: row?.revision ?? null });
}

export async function onRequestPut({ request, env }) {
  if (!(await isAdmin(request, env.PHOTO_ADMIN_PASSWORD))) return error("관리자 비밀번호를 확인해주세요.", 401);
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > 512000) return error("사진 목록이 너무 큽니다.", 413);
  let input;
  try { input = JSON.parse(raw); } catch { return error("사진 목록 형식이 올바르지 않습니다.", 400); }
  const { content, revision } = input || {};
  if (!Array.isArray(content?.photos) || !Array.isArray(content?.projects) ||
      !(revision === null || typeof revision === "string") ||
      !content.photos.every(validImage) || !content.projects.every((item) =>
        validImage(item) && (item.gallery === undefined ||
          Array.isArray(item.gallery) && item.gallery.every(validImage)))) {
    return error("사진 목록과 이미지 주소를 확인해주세요.", 400);
  }

  const current = await env.DB.prepare("SELECT revision FROM photo_content WHERE id=1").first();
  if ((current?.revision ?? null) !== revision) return error("다른 변경 사항이 먼저 저장됐습니다. 새로고침 후 다시 수정해주세요.", 409);

  // The website's live content is stored in D1. Commit it there first so a
  // broken GitHub backup credential cannot prevent the admin from publishing.
  const nextRevision = crypto.randomUUID();
  const result = revision === null
    ? await env.DB.prepare("INSERT OR IGNORE INTO photo_content (id, content, revision) VALUES (1, ?, ?)").bind(JSON.stringify(content), nextRevision).run()
    : await env.DB.prepare("UPDATE photo_content SET content=?, revision=? WHERE id=1 AND revision=?").bind(JSON.stringify(content), nextRevision, revision).run();
  if (result.meta.changes !== 1) return error("저장 경합이 발생했습니다. 새로고침 후 다시 저장해주세요.", 409);

  try {
    await saveContentToGitHub(env, content);
    return json({ revision: nextRevision, githubSaved: true });
  } catch (cause) {
    console.error("GitHub photo backup failed", cause?.message || cause?.name || "Error");
    const authFailed = /GitHub sync failed \(401\)/.test(cause?.message || "");
    return json({
      revision: nextRevision,
      githubSaved: false,
      githubStatus: authFailed ? "auth_failed" : "failed"
    });
  }
}

