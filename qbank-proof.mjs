const encoder = new TextEncoder();
const decoder = new TextDecoder();

function base64url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeUrl(value) {
  return Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), character => character.charCodeAt(0));
}

function signingKey(secret) {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign','verify']);
}

export async function signQbankProof(secret, { userId, questionId, isCorrect }) {
  const body = base64url(encoder.encode(JSON.stringify({
    userId, questionId, isCorrect, expiresAt: Date.now() + 3600000
  })));
  const signature = await crypto.subtle.sign('HMAC', await signingKey(secret), encoder.encode(body));
  return body + '.' + base64url(new Uint8Array(signature));
}

export async function verifyQbankProof(secret, proof, { userId, questionId }) {
  if (!secret || typeof proof !== 'string' || proof.length > 2048 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(proof)) return null;
  try {
    const [body, signature] = proof.split('.');
    if (!await crypto.subtle.verify('HMAC', await signingKey(secret), decodeUrl(signature), encoder.encode(body))) return null;
    const value = JSON.parse(decoder.decode(decodeUrl(body)));
    if (value.userId !== userId || value.questionId !== questionId || !Number.isFinite(value.expiresAt)
      || value.expiresAt <= Date.now() || typeof value.isCorrect !== 'boolean') return null;
    return { isCorrect: value.isCorrect };
  } catch {
    return null;
  }
}
