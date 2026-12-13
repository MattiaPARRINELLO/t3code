# OpenUI fences

An assistant reply can carry a ` ```openui ` fence. Instead of syntax highlighting the source,
the chat parses it as [OpenUI Lang](https://openui.com/docs/openui-lang) and draws it with a small
library of T3-styled components.

This is a proof of concept: it answers "does a coding agent's answer read better as a card, a table
and a few stats than as markdown" before any of it is worth maintaining.

![Two fences rendered in the chat: a pull request summary with a warning, four stats, a checks
table and a paragraph, then a review card with a badge, two scores, a callout and a
snippet](images/openui-fences.png)

## Where it lives

| File                                                                                    | Role                                                       |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| [`openuiLibrary.tsx`](../../apps/web/src/components/chat/openuiLibrary.tsx)             | The component library: schemas, renderers, prompt copy     |
| [`openuiProgram.ts`](../../apps/web/src/components/chat/openuiProgram.ts)               | Decides whether a fence is drawable or must stay as source |
| [`MarkdownOpenUiBlock.tsx`](../../apps/web/src/components/chat/MarkdownOpenUiBlock.tsx) | The fence renderer, a sibling of the Mermaid block         |
| [`ChatMarkdown.tsx`](../../apps/web/src/components/ChatMarkdown.tsx)                    | Dispatches `language === "openui"`                         |

The library is the source of truth for the model: `openUiLibrary.prompt()` prints the system prompt
that describes every component, its positional arguments and the syntax rules. Do not hand-copy
signatures into a prompt and expect them to stay true; read them from the library.

## What a reply looks like

````text
```openui
root = Stack([status, checks, note])
status = Card("Run status", [counts])
counts = Stats([passed, failed])
passed = Stat("Passed", "412", "up from 398")
failed = Stat("Failed", "3", "same suite")
checks = Table(["Check", "State"], [["lint", "green"], ["unit", "green"]])
note = Callout("warning", "Flaky", "The auth retry test failed twice.")
```
````

Rules the parser enforces:

- one statement per line, `identifier = Expression`;
- the entry point is `root`, and it must be a component (`Stack` is the usual one);
- arguments are positional, in the order the schema declares them, so `Stat("Passed", "412")`
  works and `Stat(label: "Passed")` does not;
- every defined name except `root` must be reachable from `root`, or it is dropped;
- strings are double-quoted.

## Prompting an agent

Paste the output of `openUiLibrary.prompt()` into the project's `AGENTS.md` (or a skill) and tell it
when to reach for a fence, for example "use a ` ```openui ` fence for status summaries and PR
reviews, markdown everywhere else". The generated prompt forbids markdown inside the program, so
keep the "where" decision in your own instructions.

## Behaviour

- A **closed** fence renders as UI. An unfinished fence shows its source, because a program without
  a root statement renders an empty box, which reads as a glitch mid-answer.
- A fence that fails validation (unknown component, missing required prop) stays as source. A
  half-empty box is worse than the code the reader can copy.
- The header button switches between the rendered UI and the source.
- The fence never runs actions or queries; the library declares no action or function, so the model
  has nothing to call.

## Not in the POC

- Web and desktop only. `apps/mobile` renders the fence as a code block, because the OpenUI React
  runtime is DOM-only and no React Native runtime exists.
- No custom design pass: the components use existing chat tokens, not the full T3 component set.
- No progressive rendering. Mermaid behaves the same way; rendering each partial program would need
  a stable fallback for the half-built frames.
- The package auto-mounts an OpenUI Inspect widget in development builds. It disappears in
  production; do not ship it by mistake.
- `@openuidev/react-lang` is MIT and tree-shakeable, but it is a real dependency: check the bundle
  delta in `vp run report` before treating this as a shipping feature.
