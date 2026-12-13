import { expect, it } from "vite-plus/test";

import { openUiLibrary } from "./openuiLibrary";
import { isRenderableOpenUiProgram } from "./openuiProgram";

// Kept in sync with the example in docs/internals/18-openui-fences.md.
const DOC_PROGRAM = [
  "root = Stack([status, checks, note])",
  'status = Card("Run status", [counts])',
  "counts = Stats([passed, failed])",
  'passed = Stat("Passed", "412", "up from 398")',
  'failed = Stat("Failed", "3", "same suite")',
  'checks = Table(["Check", "State"], [["lint", "green"], ["unit", "green"]])',
  'note = Callout("warning", "Flaky", "The auth retry test failed twice.")',
].join("\n");

it("accepts the documented program", () => {
  expect(isRenderableOpenUiProgram(DOC_PROGRAM)).toBe(true);
});

it("rejects a program that names a component the library does not have", () => {
  expect(isRenderableOpenUiProgram('root = Unknown("nope")')).toBe(false);
});

it("rejects prose that happens to sit in a fence", () => {
  expect(isRenderableOpenUiProgram("Here is the summary of the run.")).toBe(false);
});

it("describes every component in the generated prompt", () => {
  const prompt = openUiLibrary.prompt();
  for (const name of Object.keys(openUiLibrary.components)) {
    expect(prompt).toContain(name);
  }
});
