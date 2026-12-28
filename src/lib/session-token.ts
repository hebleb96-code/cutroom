export const SESSION_COOKIE = "cutroom_sid";

// 32 bytes, base64url, no padding. This is the cookie secret, not the session id.
export const SESSION_TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

export function newSessionToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}
