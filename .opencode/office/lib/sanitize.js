'use strict';

/**
 * Text and path sanitization for the office visualizer.
 * Everything that leaves the bridge towards the browser goes through here:
 * no control characters, no bidi/invisible smuggling, bounded length.
 */

const INVISIBLE_RE = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u{E0000}-\u{E007F}]/gu;
const SPACES_RE = /\s+/g;

/** Strip dangerous invisible/control characters and collapse whitespace. */
function cleanText(value, max = 120) {
  if (value === null || value === undefined) return '';
  let text = String(value).normalize('NFKC').replace(INVISIBLE_RE, ' ').replace(SPACES_RE, ' ').trim();
  const limit = Math.max(1, Number.isFinite(max) ? Math.floor(max) : 120);
  if (text.length > limit) {
    text = limit > 1 ? text.slice(0, limit - 1).trimEnd() + '…' : text.slice(0, 1);
  }
  return text;
}

/** Cross-platform basename that accepts both `/` and `\` separators. */
function baseName(value, max = 48) {
  const raw = String(value === null || value === undefined ? '' : value).replace(INVISIBLE_RE, '');
  const parts = raw.split(/[\\/]+/).filter(Boolean);
  return cleanText(parts.length ? parts[parts.length - 1] : '', max);
}

/** Redact common credential shapes from free text (commands, URLs, prompts, titles). */
function redactSecrets(value, max = 120) {
  let text = String(value === null || value === undefined ? '' : value).normalize('NFKC').replace(INVISIBLE_RE, ' ');
  text = text
    .replace(/(\/\/)[^/\s:@]+(?::[^/\s@]*)?@/g, '$1***@')
    .replace(/([?&](?:token|key|api_key|apikey|secret|password|passwd|access_token|auth)=)[^&\s"']+/gi, '$1***')
    .replace(/(?<![?&])\b((?:x-)?api[-_]?key|authorization|proxy-authorization|cookie|set-cookie|password|passwd|access[-_]?token|client[-_]?secret|secret|token)\s*([:=])\s*(?:(Bearer|Basic|Token)\s+)?"?([^"\s*]+)"?/gi, (m, key, sep, scheme) => `${key}${sep}${scheme ? ' ' + scheme + ' ' : ' '}***`)
    .replace(/\b(Bearer|Basic|Token)\s+[A-Za-z0-9._~+/=-]{4,}/gi, '$1 ***')
    .replace(/\b(--?(?:password|passwd|pass|token|api[-_]?key|apikey|secret|auth|access[-_]?token|client[-_]?secret|bearer)(?:=|\s+))("[^"]*"|'[^']*'|\S+)/gi, '$1***')
    .replace(/(\b(?:-u|--user)\s+)[^\s"']+/gi, '$1***')
    .replace(/\b(sk-[A-Za-z0-9_-]{8,}|gh[pousr]_[A-Za-z0-9]{8,}|xox[baprs]-[A-Za-z0-9-]{8,}|AKIA[0-9A-Z]{12,}|npm_[A-Za-z0-9]{8,})\b/g, '***')
    .replace(/\b(_authToken=)[^&\s;]+/gi, '$1***')
    .replace(/(https?:\/\/)[^/\s:@]+:[^/\s@]+@/gi, '$1***@');
  return cleanText(text, max);
}

/** First line of a command, without leading env assignments noise. */
function shortCommand(value, max = 64) {
  const lines = String(value === null || value === undefined ? '' : value).replace(/\r\n?/g, '\n').split('\n');
  let first = lines.map((line) => line.replace(INVISIBLE_RE, ' ').trim()).find(Boolean) || '';
  // Drop leading VAR=value env assignments (common source of inline API keys).
  first = first.replace(/^(?:[A-Za-z_][A-Za-z0-9_]*=(?:"[^"]*"|'[^']*'|\S+)\s+)+/, '');
  return redactSecrets(first, max);
}

/** Extract hostname (or a plain query) from a URL without leaking query strings. */
function shortUrl(value, max = 48) {
  const raw = cleanText(value, 300);
  if (!raw) return '';
  try {
    const url = new URL(raw);
    return cleanText(url.hostname.replace(/^www\./, '') + (url.pathname !== '/' ? url.pathname : ''), max);
  } catch {
    return cleanText(raw, max);
  }
}

/** Truncate a path to its last two segments for display. */
function shortPath(value, max = 48) {
  const raw = String(value === null || value === undefined ? '' : value).replace(INVISIBLE_RE, '');
  const parts = raw.split(/[\\/]+/).filter(Boolean);
  const tail = parts.slice(-2).join('/');
  return cleanText(tail || raw, max);
}

function isSafeId(value, max = 64) {
  return typeof value === 'string' && value.length > 0 && value.length <= max && /^[A-Za-z0-9_.:/@-]+$/.test(value);
}

module.exports = { cleanText, baseName, shortCommand, shortUrl, shortPath, isSafeId, redactSecrets, INVISIBLE_RE };
