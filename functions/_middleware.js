const allowedOrigins = new Set([
  "https://beginsdesign.co.kr",
  "https://www.beginsdesign.co.kr",
  "https://beginsdesign-site.web.app",
  "https://beginsdesign-site.firebaseapp.com",
]);

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

export async function onRequest({ request, next }) {
  const origin = request.headers.get("Origin") || "";
  if (request.method === "OPTIONS") {
    const method = request.headers.get("Access-Control-Request-Method") || "";
    if (!allowedOrigins.has(origin) || !["GET", "POST", "PUT"].includes(method)) {
      return new Response(null, { status: 403 });
    }
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }

  const response = await next();
  if (!allowedOrigins.has(origin)) return response;
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(corsHeaders(origin))) headers.set(name, value);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
