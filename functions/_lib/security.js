const encoder = new TextEncoder();

export async function isAdmin(request, password) {
  if (typeof password !== "string" || password.length < 16) return false;
  const actual = request.headers.get("Authorization") || "";
  const expected = "Basic " + btoa(String.fromCharCode(...encoder.encode("admin:" + password)));
  const [a, b] = await Promise.all([actual, expected].map((value) =>
    crypto.subtle.digest("SHA-256", encoder.encode(value))));
  const left = new Uint8Array(a);
  const right = new Uint8Array(b);
  return left.reduce((difference, byte, index) => difference | (byte ^ right[index]), 0) === 0;
}

export const json = (value, status = 200) => Response.json(value, {
  status,
  headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }
});

export const error = (message, status) => json({ message }, status);

