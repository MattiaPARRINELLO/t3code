import { createParser } from "@openuidev/react-lang";

import { openUiLibrary } from "./openuiLibrary";

// One parser per library: createParser memoizes by library identity, and the
// chat re-renders on every token, so the parse result is cached per program.
const parser = createParser(openUiLibrary.toJSONSchema(), openUiLibrary.root);

const CACHE_LIMIT = 64;
const renderable = new Map<string, boolean>();

/**
 * True when a fence can be drawn as UI rather than shown as source.
 *
 * A program with an unknown component or a missing required prop still parses,
 * but renders a half-empty box, which reads worse than the source it came from.
 */
export function isRenderableOpenUiProgram(code: string): boolean {
  const cached = renderable.get(code);
  if (cached !== undefined) {
    return cached;
  }
  const result = parser.parse(code);
  const ok = result.root !== null && result.meta.errors.length === 0;
  if (renderable.size >= CACHE_LIMIT) {
    const oldest = renderable.keys().next();
    if (!oldest.done) {
      renderable.delete(oldest.value);
    }
  }
  renderable.set(code, ok);
  return ok;
}
