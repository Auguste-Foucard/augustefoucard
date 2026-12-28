const enc = new TextEncoder();
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map((x) => x.toString(16).padStart(2, '0')).join('');
const ALPHA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export function code(n: number): string { let o = ''; while (o.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n))) if (b < 248 && o.length < n) o += ALPHA[b % 31]; return o; }
export const token = () => hex(crypto.getRandomValues(new Uint8Array(32)));
export const sha = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
export async function hashPw(pw: string, salt: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100_000 }, k, 256));
}
export async function same(a: string, b: string): Promise<boolean> { const [x, y] = [await sha(a), await sha(b)]; let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i); return d === 0; }
