/**
 * Pure query matching for the command palette.
 *
 * Mirrors the tokenization and AND semantics of the server-side blog search
 * in `convex/blog.ts` (`query?.trim().toLowerCase()` split on whitespace,
 * every token must be a substring of the haystack), so client-side palette
 * matches behave the same way as the blog search they supplement.
 */

/**
 * Split a raw query into lowercase tokens on any run of whitespace.
 * Leading/trailing whitespace and repeated tokens are harmless: repeated
 * tokens simply re-check the same substring (mirrors RM-6, which does not
 * deduplicate), and an empty or whitespace-only query yields no tokens.
 */
export function tokenize(query: string): string[] {
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((token) => token.length > 0);
}

/**
 * True when every token appears (case-insensitively) as a substring of the
 * haystack. Token order is irrelevant. An empty token list matches any
 * haystack, matching the "no query" case.
 *
 * Tokens are expected to come from `tokenize` (already lowercase), but are
 * lowercased here as well so direct callers get case-insensitive matching.
 */
export function matchesEntry(tokens: readonly string[], haystack: string): boolean {
  const loweredHaystack = haystack.toLowerCase();
  return tokens.every((token) => loweredHaystack.includes(token.toLowerCase()));
}
