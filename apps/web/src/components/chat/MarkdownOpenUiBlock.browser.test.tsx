import { Renderer } from "@openuidev/react-lang";
import { expect, it } from "vite-plus/test";

import { render } from "../../../test/render";
import { MarkdownOpenUiBlock } from "./MarkdownOpenUiBlock";
import { openUiLibrary } from "./openuiLibrary";

const PROGRAM = `root = Stack([summary, rows, note])
summary = Card("Run status", [Stats([passed, failed])])
passed = Stat("Passed", "412", "up from 398")
failed = Stat("Failed", "3", "same suite")
rows = Table(["Check", "State"], [["lint", "green"], ["unit", "green"]])
note = Callout("warning", "Flaky", "The auth retry test failed twice.")`;

it("renders a program built from the chat library", async () => {
  await using screen = await render(<Renderer response={PROGRAM} library={openUiLibrary} />);

  await expect.element(screen.getByText("Run status")).toBeVisible();
  await expect.element(screen.getByText("412")).toBeVisible();
  await expect.element(screen.getByText("Flaky")).toBeVisible();
  await expect.element(screen.getByRole("cell", { name: "lint" })).toBeVisible();
});

it("falls back to the fence source when the program is invalid", async () => {
  await using screen = await render(
    <MarkdownOpenUiBlock
      code={'root = Unknown("nope")'}
      fenceTitle={null}
      theme="light"
      isStreaming={false}
    >
      <pre>
        <code>{'root = Unknown("nope")'}</code>
      </pre>
    </MarkdownOpenUiBlock>,
  );

  await expect.element(screen.getByText('root = Unknown("nope")')).toBeVisible();
});

it("keeps the source visible while the fence streams", async () => {
  await using screen = await render(
    <MarkdownOpenUiBlock code={PROGRAM} fenceTitle={null} theme="light" isStreaming>
      <pre>
        <code>{PROGRAM}</code>
      </pre>
    </MarkdownOpenUiBlock>,
  );

  expect(screen.container.textContent).toContain("root = Stack");
});
