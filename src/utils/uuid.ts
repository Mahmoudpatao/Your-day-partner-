/**
 * Your Day Partner — UUID & Identifier Utilities
 * Invariant: RFC 4122 Version 4 UUID format across all entities.
 */

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const UuidUtils = {
  /**
   * Generate an RFC 4122 v4 UUID string
   */
  generate(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    // Fallback for environments lacking crypto.randomUUID
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  },

  /**
   * Validate whether a string is a valid UUIDv4
   */
  isValid(str?: string | null): boolean {
    if (!str) return false;
    return UUID_REGEX.test(str);
  },

  /**
   * Deterministically generate a valid RFC 4122 UUID from a legacy seed slug
   * (e.g. 'prov_egypt_1' -> deterministic valid UUID)
   */
  fromSeed(seed: string): string {
    let h1 = 0xdeadbeef,
      h2 = 0x41c6ce57;
    for (let i = 0; i < seed.length; i++) {
      const ch = seed.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);

    const s1 = (h1 >>> 0).toString(16).padStart(8, '0');
    const s2 = (h2 >>> 0).toString(16).padStart(8, '0');
    const s3 = ((h1 ^ h2) >>> 0).toString(16).padStart(8, '0');
    const s4 = ((h1 + h2) >>> 0).toString(16).padStart(8, '0');
    const full = s1 + s2 + s3 + s4;

    // Ensure valid RFC 4122 v4 format (4 in position 13, [89ab] in position 17)
    return `${full.slice(0, 8)}-${full.slice(8, 12)}-4${full.slice(13, 16)}-a${full.slice(17, 20)}-${full.slice(20, 32)}`;
  },
};
