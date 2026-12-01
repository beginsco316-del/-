import { getStore } from "@netlify/blobs";

export default async function handler(request) {
  const { payload } = await request.json();
  const { id, created_at: createdAt, data } = payload ?? {};
  const timestamp = Date.parse(createdAt);
  if (typeof id !== "string" || !/^[a-z0-9-]+$/i.test(id) ||
      !Number.isFinite(timestamp) ||
      !["name", "phone", "space", "message"].every((field) => typeof data?.[field] === "string")) {
    return new Response(null, { status: 204 });
  }

  const { name, phone, space, message } = data;
  const store = getStore({ name: "contact-inquiries", consistency: "strong" });
  const key = new Date(timestamp).toISOString() + "/" + id;
  await store.setJSON(key, { name, phone, space, message, createdAt }, { onlyIfNew: true });
  return new Response(null, { status: 204 });
}
