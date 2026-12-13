import { Renderer } from "@openuidev/react-lang";
import { useGT } from "gt-react";
import { CodeIcon, LayoutGridIcon } from "lucide-react";
import { use, useState, type ReactNode } from "react";

import { RenderErrorBoundary } from "../RenderErrorBoundary";
import { Button } from "../ui/button";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { MarkdownCodeBlock } from "./MarkdownCodeBlock";
import { findRevealRef, MarkdownFindContext } from "./markdownFindContext";
import { openUiLibrary } from "./openuiLibrary";
import { isRenderableOpenUiProgram } from "./openuiProgram";

/**
 * Renders a ```openui fence with the T3 chat component library.
 *
 * While the fence is still streaming we keep the highlighted source visible:
 * the OpenUI parser tolerates a partial program, but a program without a root
 * statement renders nothing, and an empty box mid-answer reads as a glitch.
 */
export function MarkdownOpenUiBlock({
  code,
  fenceTitle,
  theme,
  isStreaming,
  children,
}: {
  code: string;
  fenceTitle: string | null;
  theme: "light" | "dark";
  isStreaming: boolean;
  children: ReactNode;
}) {
  const gt = useGT();
  const [showCode, setShowCode] = useState(false);
  const searching = use(MarkdownFindContext);
  const revealSource = () => setShowCode(true);
  const sourceRevealRef = findRevealRef(revealSource);
  const showUi = !showCode && !isStreaming && isRenderableOpenUiProgram(code);
  const toggleLabel = showCode ? gt`Show rendered UI` : gt`Show source`;
  return (
    <MarkdownCodeBlock
      code={code}
      language="openui"
      fenceTitle={fenceTitle}
      theme={theme}
      isStreaming={isStreaming}
      canWrap={!showUi}
      diagram={showUi}
      viewToggle={
        isStreaming ? null : (
          <SharedTooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost-muted"
                size="icon-xs"
                onClick={() => setShowCode((value) => !value)}
                aria-label={toggleLabel}
              />
            }
            label={toggleLabel}
          >
            {showCode ? <LayoutGridIcon className="size-3" /> : <CodeIcon className="size-3" />}
          </SharedTooltipTrigger>
        )
      }
    >
      {showUi ? (
        <RenderErrorBoundary resetKeys={[code]} fallback={children}>
          <Renderer response={code} library={openUiLibrary} />
          {searching ? (
            <pre ref={sourceRevealRef} hidden aria-hidden>
              {code}
            </pre>
          ) : null}
        </RenderErrorBoundary>
      ) : (
        children
      )}
    </MarkdownCodeBlock>
  );
}
