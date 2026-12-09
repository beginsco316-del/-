import { error, isAdmin, json } from "../_lib/security.js";

function imageType(bytes) {
  const data = new Uint8Array(bytes, 0, Math.min(12, bytes.byteLength));
  const hex = Array.from(data, (byte) => byte.toString(16).padStart(2, "0")).join("");
  if (hex.startsWith("89504e470d0a1a0a")) return "image/png";
  if (hex.startsWith("ffd8ff")) return "image/jpeg";
  if (hex.startsWith("52494646") && hex.slice(16, 24) === "57454250") return "image/webp";
  return null;
}

export async function onRequest({ request, env, params }) {
  const id = params.id;
  if (!/^[a-f0-9-]{36}$/i.test(id)) return error("사진 주소가 올바르지 않습니다.", 400);
  if (request.method === "GET") {
    const { value, metadata } = await env.PHOTOS.getWithMetadata(id, { type: "arrayBuffer" });
    if (!value) return error("사진을 찾을 수 없습니다.", 404);
    return new Response(value, { headers: {
      "Content-Type": metadata?.contentType || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=31536000, immutable"
    }});
  }
  if (request.method !== "PUT") return error("지원하지 않는 요청입니다.", 405);
  if (!(await isAdmin(request, env.PHOTO_ADMIN_PASSWORD))) return error("관리자 비밀번호를 확인해주세요.", 401);
  const bytes = await request.arrayBuffer();
  const type = imageType(bytes);
  if (!type || bytes.byteLength > 4 * 1024 * 1024) return error("4MB 이하 JPG, PNG, WebP 사진을 선택해주세요.", 400);
  const existing = await env.PHOTOS.get(id, { type: "arrayBuffer" });
  if (existing) {
    const previous = new Uint8Array(existing);
    const next = new Uint8Array(bytes);
    if (previous.length !== next.length || previous.some((byte, index) => byte !== next[index])) return error("사진을 다시 선택해주세요.", 409);
  } else {
    await env.PHOTOS.put(id, bytes, { metadata: { contentType: type } });
  }
  return json({ uploaded: true });
}

