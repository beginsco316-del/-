import { error, json } from "../_lib/security.js";

const recipients = ["begins009@gmail.com", "begins_@naver.com"];
const maxBodyBytes = 16000;

export async function onRequestPost({ request, env }) {
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).length > maxBodyBytes) return error("문의 내용이 너무 깁니다.", 413);
    const data = new URLSearchParams(raw);
    if (data.get("website")) return json({ accepted: true, emailSent: true });

    const name = (data.get("name") || "").trim();
    const phone = (data.get("phone") || "").trim();
    const space = (data.get("space") || "").trim();
    const message = (data.get("message") || "").trim();
    if (!name || !phone || !space || !message || name.length > 120 || phone.length > 80 || space.length > 120 || message.length > 12000) {
      return error("필수 문의 항목을 확인해주세요.", 400);
    }
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    await env.DB.prepare("INSERT INTO inquiries (id, name, phone, space, message, created_at, email_sent) VALUES (?, ?, ?, ?, ?, ?, 0)")
      .bind(id, name, phone, space, message, createdAt).run();

    let emailSent = false;
    if (env.RESEND_API_KEY && env.RESEND_FROM) {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: env.RESEND_FROM,
          to: recipients,
          subject: `[BEGIN.S DESIGN] 새 홈페이지 문의 - ${name}`,
          text: `새 문의가 접수되었습니다.\n\n이름: ${name}\n연락처: ${phone}\n공간 유형: ${space}\n\n문의 내용:\n${message}\n\n접수 시간: ${createdAt}`
        })
      });
      emailSent = response.ok;
      if (emailSent) await env.DB.prepare("UPDATE inquiries SET email_sent=1 WHERE id=?").bind(id).run();
      else console.error("Inquiry email provider rejected a message", response.status);
    } else {
      console.error("Inquiry email is not configured");
    }

    return json({ accepted: true, emailSent });
  } catch (cause) {
    console.error("Inquiry submission failed", cause?.name || "Error");
    return error("문의를 저장하지 못했습니다. 잠시 후 다시 시도해주세요.", 503);
  }
}

