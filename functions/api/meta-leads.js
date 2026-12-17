const enc = new TextEncoder();
const MAX = 128 * 1024;
const idOK = v => typeof v === "string" && /^\d{4,30}$/.test(v);
const reply = (s, status = 200) => new Response(s, {status,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
const allowedForms = env => new Set(String(env.META_FORM_IDS || "").split(",").map(s=>s.trim()).filter(idOK));
async function confirmToken(actual, expected) {
  if (!actual || !expected || actual.length > 300) return false;
  const [a,b] = await Promise.all([actual,expected].map(x=>crypto.subtle.digest("SHA-256",enc.encode(x))));
  return new Uint8Array(a).reduce((m,x,i)=>m|(x^new Uint8Array(b)[i]),0)===0;
}
export async function onRequestGet({request,env}) {
  const p = new URL(request.url).searchParams;
  const challenge=p.get("hub.challenge");
  if (p.get("hub.mode")!=="subscribe" || !challenge || !/^\d{1,30}$/.test(challenge) ||
      !(await confirmToken(p.get("hub.verify_token"),env.META_VERIFY_TOKEN))) return reply("Forbidden",403);
  return reply(challenge);
}
export async function onRequestPost({request,env}) {
  const forms=allowedForms(env);
  if (!env.META_APP_SECRET || !env.META_PAGE_TOKEN || !idOK(env.META_PAGE_ID) || !forms.size ||
      !/^v\d{1,2}\.\d$/.test(env.META_GRAPH_VERSION || "") || !env.DB || !env.RESEND_API_KEY || !env.RESEND_FROM) return reply("Not configured",503);
  const sig=/^sha256=([0-9a-f]{64})$/i.exec(request.headers.get("x-hub-signature-256") || "");
  if (!sig) return reply("Forbidden",403);
  try {
    const reader=request.body?.getReader();
    if (!reader) return reply("Invalid request",400);
    let chunks=[], length=0;
    for (;;) {
      const {done,value}=await reader.read();
      if (done) break;
      length+=value.byteLength;
      if (length>MAX) { await reader.cancel(); return reply("Too large",413); }
      chunks.push(value);
    }
    const bytes=new Uint8Array(length);
    let offset=0;
    for (const chunk of chunks) { bytes.set(chunk,offset);offset+=chunk.byteLength; }
    const key=await crypto.subtle.importKey("raw",enc.encode(env.META_APP_SECRET),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
    const signature=Uint8Array.from(sig[1].match(/../g).map(h=>parseInt(h,16)));
    if (!(await crypto.subtle.verify("HMAC",key,signature,bytes))) return reply("Forbidden",403);
    let data;
    try { data=JSON.parse(new TextDecoder().decode(bytes)); } catch { return reply("Invalid request",400); }
    if (data?.object!=="page" || !Array.isArray(data.entry)) return reply("Ignored");
    for (const entry of data.entry) {
      if (entry?.id!==env.META_PAGE_ID || !Array.isArray(entry.changes)) continue;
      for (const change of entry.changes) {
        const v=change?.value;
        if (change?.field!=="leadgen" || v?.page_id!==env.META_PAGE_ID || !forms.has(v.form_id) || !idOK(v.leadgen_id)) continue;
        await handleLead(v,env);
      }
    }
    return reply("OK");
  } catch {
    console.error("Meta inquiry processing failed; provider retry requested");
    return reply("Retry",503);
  }
}
async function handleLead(v,env) {
  const id="meta:"+v.leadgen_id;
  const lookup=()=>env.DB.prepare("SELECT created_at,email_sent FROM inquiries WHERE id=?").bind(id).first();
  let row=await lookup();
  if (row?.email_sent) return;
  if (!row) {
    const url=new URL("https://graph.facebook.com/"+env.META_GRAPH_VERSION+"/"+v.leadgen_id);
    url.searchParams.set("fields","id,form_id,created_time,field_data");
    const res=await fetch(url,{headers:{Authorization:"Bearer "+env.META_PAGE_TOKEN},redirect:"error",signal:AbortSignal.timeout(5500)});
    if (!res.ok) throw Error("Lead lookup not available");
    const d=await res.json();
    if (d.id!==v.leadgen_id || d.form_id!==v.form_id || !Array.isArray(d.field_data)) throw Error("Meta lead did not match the submitted form");
    const field=(key,max)=>{
      const values=d.field_data.filter(f=>f?.name===key);
      const raw=values.length===1 && values[0].values?.length===1 ? values[0].values[0] : null;
      if (typeof raw!=="string") throw Error("Required field missing");
      const s=raw.trim();
      if (!s || s.length>max || /[\r\n]/.test(s)) throw Error("Required field invalid");
      return s;
    };
    const name=field("full_name",120),phone=field("phone_number",80);
    if (!/^[+\d().\s-]+$/.test(phone) || phone.replace(/\D/g,"").length<7) throw Error("Phone format rejected");
    const ts=Date.parse(d.created_time);
    if (!Number.isFinite(ts)) throw Error("Lead timestamp missing");
    await env.DB.prepare("INSERT INTO inquiries (id,name,phone,space,message,created_at,email_sent) VALUES (?,?,?,?,?,?,0) ON CONFLICT(id) DO NOTHING")
      .bind(id,name,phone,"사무실","[메타 광고 신청 · 고객이 입력한 문의 내용 없음]",new Date(ts).toISOString()).run();
    row=await lookup();
    if (!row) throw Error("Failed to read back saved inquiry");
    if (row.email_sent) return;
  }
  const mail=await fetch("https://api.resend.com/emails",{
    method:"POST", redirect:"error", signal:AbortSignal.timeout(5500),
    headers:{Authorization:"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"meta-inquiry/"+v.leadgen_id},
    body:JSON.stringify({from:env.RESEND_FROM,to:["begins009@gmail.com","begins_@naver.com"],
      subject:"[BEGIN.S DESIGN] 사무실 광고 문의 접수",
      text:"메타 광고 문의가 접수되었습니다.\n접수 시각: "+row.created_at+"\n이름과 전화번호는 회사 관리자 문의 내역에서 확인하세요.\nhttps://beginsdesign.co.kr/manage-photos"})
  });
  if (!mail.ok) throw Error("Mail provider rejected the request");
  await env.DB.prepare("UPDATE inquiries SET email_sent=1 WHERE id=?").bind(id).run();
}
