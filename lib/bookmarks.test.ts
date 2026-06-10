import { describe, it, expect } from "vitest";
import { mergeBookmarks } from "./bookmarks";

describe("mergeBookmarks", () => {
  it("unions and de-duplicates", () => {
    expect(mergeBookmarks(["a", "b"], ["b", "c"])).toEqual(["b", "c", "a"]);
  });

  it("handles empty inputs", () => {
    expect(mergeBookmarks([], [])).toEqual([]);
    expect(mergeBookmarks(["x"], [])).toEqual(["x"]);
    expect(mergeBookmarks([], ["y"])).toEqual(["y"]);
  });

  it("keeps remote ordering ahead of local-only", () => {
    expect(mergeBookmarks(["local1"], ["r1", "r2"])).toEqual(["r1", "r2", "local1"]);
  });
});
