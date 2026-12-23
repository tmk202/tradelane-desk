/**
 * oaw-receipt.mjs — Zero-dependency Open Agentic Web Receipt & sly_data Redaction Library
 *
 * Reusable browser & Node 22+ ES module (Apache-2.0) that lets any Open Agentic Web site:
 *  1. Canonicalize structured action payloads deterministically (sorted keys).
 *  2. Compute WebCrypto SHA-256 tamper-evident digests for irreversible actions.
 *  3. Verify receipts (detecting 1-byte tampering).
 *  4. Redact deny-by-default sly_data fields before any cross-origin peer request.
 */

export function canonicalize(value) {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return "[" + value.map(canonicalize).join(",") + "]";
  }
  const keys = Object.keys(value).sort();
  return "{" + keys.map((k) => JSON.stringify(k) + ":" + canonicalize(value[k])).join(",") + "}";
}

export async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Strip private sly_data keys from an object before any cross-origin peer call.
 * Returns { sanitized, redactedKeys }.
 */
export function redactSlyData(payload, privateKeys = ["supplierName", "unitFobUsd", "targetRetailUsd", "marginNote"]) {
  const sanitized = {};
  const redactedKeys = [];
  for (const [k, v] of Object.entries(payload || {})) {
    if (privateKeys.includes(k)) {
      if (v !== undefined && v !== null && v !== "") {
        redactedKeys.push(k);
      }
      continue;
    }
    sanitized[k] = v;
  }
  return { sanitized, redactedKeys };
}

/**
 * Create a tamper-evident SHA-256 receipt for an irreversible site action.
 */
export async function createReceipt({ receiptId, action, origin, payload, redactedSlyKeys = [] }) {
  const body = {
    schema: "oaw-receipt/v1",
    receiptId,
    action,
    origin,
    issuedAt: new Date().toISOString(),
    redactedSlyKeys: [...redactedSlyKeys].sort(),
    payload,
  };
  const canonical = canonicalize(body);
  const sha256 = await sha256Hex(canonical);
  return { ...body, sha256 };
}

/**
 * Verify a receipt's SHA-256 integrity. Returns { valid, expected, actual }.
 */
export async function verifyReceipt(receipt) {
  if (!receipt || typeof receipt !== "object" || typeof receipt.sha256 !== "string") {
    return { valid: false, expected: null, actual: null };
  }
  const { sha256, ...body } = receipt;
  const actual = await sha256Hex(canonicalize(body));
  return {
    valid: actual === sha256,
    expected: sha256,
    actual,
  };
}
