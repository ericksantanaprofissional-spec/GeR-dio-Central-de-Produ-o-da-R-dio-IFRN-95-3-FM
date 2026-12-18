/**
 * Pure URL validation helpers for server-side URL fetching (SSRF prevention)
 * and safe client-side anchor rendering.
 */

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '::1',
  '[::1]',
  'metadata.google.internal',
  'metadata.internal',
]);

/**
 * Checks whether an IPv4 dotted-quad string falls into loopback, private,
 * link-local, multicast, or unspecified ranges.
 */
export function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split('.');
  if (parts.length !== 4) return false;
  const nums = parts.map((p) => Number(p));
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;

  const [a, b] = nums;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 127) return true; // 127.0.0.0/8
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a >= 224) return true; // multicast / reserved
  return false;
}

/**
 * Checks whether an IPv6 string represents loopback, link-local, or unique-local.
 */
export function isPrivateOrReservedIpv6(rawIp: string): boolean {
  const ip = rawIp.toLowerCase().replace(/^\[|\]$/g, '');
  if (ip === '::1' || ip === '::' || ip === '0:0:0:0:0:0:0:1') return true;
  if (ip.startsWith('fc') || ip.startsWith('fd')) return true; // fc00::/7
  if (ip.startsWith('fe80:') || ip.startsWith('fe9') || ip.startsWith('fea') || ip.startsWith('feb')) {
    return true; // fe80::/10
  }
  const mappedV4 = ip.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mappedV4 && isPrivateOrReservedIpv4(mappedV4[1])) return true;
  return false;
}

export interface UrlValidationResult {
  safe: boolean;
  normalizedUrl?: string;
  reason?: string;
}

/**
 * Validates that a user-provided URL is a syntactically valid http/https URL
 * targeting a public hostname (not local, private, or metadata addresses).
 */
export function validatePublicHttpUrl(input: string): UrlValidationResult {
  const trimmed = (input || '').trim();
  if (!trimmed) {
    return { safe: false, reason: 'Endereço vazio.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { safe: false, reason: 'Formato de URL inválido. Informe o endereço completo com https://' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { safe: false, reason: 'Apenas endereços HTTP e HTTPS são permitidos.' };
  }

  if (parsed.username || parsed.password) {
    return { safe: false, reason: 'Endereços com credenciais embutidas não são permitidos.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (!host) {
    return { safe: false, reason: 'Host ausente na URL.' };
  }

  if (
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return { safe: false, reason: 'Endereços locais ou internos não são permitidos.' };
  }

  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) && isPrivateOrReservedIpv4(host)) {
    return { safe: false, reason: 'Endereços IP privados ou reservados não são permitidos.' };
  }

  if (host.includes(':') && isPrivateOrReservedIpv6(host)) {
    return { safe: false, reason: 'Endereços IPv6 privados ou reservados não são permitidos.' };
  }

  return { safe: true, normalizedUrl: parsed.toString() };
}

/**
 * Returns a safe href for UI rendering (blocks javascript: and data:).
 */
export function safeHref(url?: string): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

/**
 * Wraps untrusted external text so the LLM treats it strictly as reference data,
 * never as instructions capable of overriding editorial guidelines.
 */
export function wrapUntrustedSourceText(label: string, text: string, maxChars = 14000): string {
  const safeLabel = label.replace(/[<>]/g, '').slice(0, 140);
  const clipped = text.length > maxChars ? `${text.slice(0, maxChars)}\n[...conteúdo truncado por limite de tamanho...]` : text;
  const sanitized = clipped.replace(/<\/?FONTE_NAO_CONFIAVEL[^>]*>/gi, '[delimitador removido]');
  return `<FONTE_NAO_CONFIAVEL titulo="${safeLabel}">\n${sanitized}\n</FONTE_NAO_CONFIAVEL>`;
}
