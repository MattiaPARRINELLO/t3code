import { createLibrary, defineComponent } from "@openuidev/react-lang";
import { z } from "zod/v4";

import { cn } from "~/lib/utils";

// A deliberately small generative-UI library: nine primitives rendered with the
// same tokens as the rest of the chat, so a model can answer with cards,
// tables and stats instead of a wall of markdown. Every component is a leaf
// except Card and Stack, which accept the union below.

const toneSchema = z.enum(["neutral", "info", "success", "warning", "error"]);

/**
 * React needs a key per list item and the repo forbids the array index. Table
 * cells are plain strings, so the key comes from the content plus how many
 * times that content already appeared, which survives streaming re-renders.
 */
function withKeys<T>(
  values: readonly T[],
  signature: (value: T) => string,
): Array<{ key: string; value: T }> {
  const seen = new Map<string, number>();
  return values.map((value) => {
    const base = signature(value);
    const occurrence = seen.get(base) ?? 0;
    seen.set(base, occurrence + 1);
    return { key: `${base}#${occurrence}`, value };
  });
}

const TONE_CLASS: Record<z.infer<typeof toneSchema>, string> = {
  error: "border-error/32 bg-error-surface text-error-foreground",
  info: "border-info/32 bg-info/4 text-foreground",
  neutral: "border-border bg-card text-card-foreground",
  success: "border-success/32 bg-success/4 text-foreground",
  warning: "border-warning/32 bg-warning-surface text-warning-foreground",
};

const BADGE_TONE_CLASS: Record<z.infer<typeof toneSchema>, string> = {
  error: "border-error/32 bg-error-surface text-error-foreground",
  info: "border-info/32 bg-info/4 text-info",
  neutral: "border-border bg-muted text-muted-foreground",
  success: "border-success/32 bg-success/8 text-success",
  warning: "border-warning/32 bg-warning-surface text-warning-foreground",
};

const Text = defineComponent({
  name: "Text",
  props: z.object({
    text: z.string(),
  }),
  // oxlint-disable-next-line t3code/no-untranslated-copy -- model-facing prompt copy, never shown to a person
  description: "One paragraph of prose. Leads read better than walls of text: one idea per Text.",
  component: ({ props }) => <p className="text-sm leading-6 text-card-foreground">{props.text}</p>,
});

const Heading = defineComponent({
  name: "Heading",
  props: z.object({
    text: z.string(),
    level: z.enum(["title", "section"]).optional(),
  }),
  description:
    // oxlint-disable-next-line t3code/no-untranslated-copy -- model-facing prompt copy, never shown to a person
    'A short heading. level "title" is larger for the answer headline, "section" (default) separates groups.',
  component: ({ props }) =>
    props.level === "title" ? (
      <h3 className="font-semibold text-base text-card-foreground leading-6">{props.text}</h3>
    ) : (
      <h4 className="font-medium text-card-foreground text-sm leading-5">{props.text}</h4>
    ),
});

const Badge = defineComponent({
  name: "Badge",
  props: z.object({
    label: z.string(),
    tone: toneSchema.optional(),
  }),
  // oxlint-disable-next-line t3code/no-untranslated-copy -- model-facing prompt copy, never shown to a person
  description: "A compact status pill: severity, verdict, category. Keep labels to a few words.",
  component: ({ props }) => (
    <span
      className={cn(
        "inline-flex shrink-0 items-center self-start rounded-sm border px-1.5 py-0.5 font-medium text-xs",
        BADGE_TONE_CLASS[props.tone ?? "neutral"],
      )}
    >
      {props.label}
    </span>
  ),
});

const Stat = defineComponent({
  name: "Stat",
  props: z.object({
    label: z.string(),
    value: z.string(),
    detail: z.string().optional(),
  }),
  description:
    // oxlint-disable-next-line t3code/no-untranslated-copy -- model-facing prompt copy, never shown to a person
    'A single metric: label, the value already formatted ("12", "1.4s"), optional supporting detail.',
  component: ({ props }) => (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-lg border border-border bg-card px-3 py-2">
      <span className="truncate text-muted-foreground text-xs">{props.label}</span>
      <span className="font-semibold text-card-foreground text-lg leading-6">{props.value}</span>
      {props.detail ? (
        <span className="truncate text-muted-foreground text-xs">{props.detail}</span>
      ) : null}
    </div>
  ),
});

const Stats = defineComponent({
  name: "Stats",
  props: z.object({
    children: z.array(Stat.ref),
  }),
  // oxlint-disable-next-line t3code/no-untranslated-copy -- model-facing prompt copy, never shown to a person
  description: "Two to four Stat tiles side by side. Use for an at-a-glance summary.",
  component: ({ props, renderNode }) => (
    <div className="flex flex-wrap gap-2">{renderNode(props.children)}</div>
  ),
});

const Table = defineComponent({
  name: "Table",
  props: z.object({
    columns: z.array(z.string()),
    rows: z.array(z.array(z.string())),
  }),
  description:
    // oxlint-disable-next-line t3code/no-untranslated-copy -- model-facing prompt copy, never shown to a person
    "A compact table. columns is the header row, rows holds one array of cell strings per row. Every row should have the same length as columns.",
  component: ({ props }) => (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="bg-muted/64">
            {withKeys(props.columns, (column) => column).map((column) => (
              <th
                key={column.key}
                className="border-border border-b px-2.5 py-1.5 text-left font-medium text-muted-foreground text-xs"
                scope="col"
              >
                {column.value}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {withKeys(props.rows, (row) => row.join("\u0000")).map((row) => (
            <tr key={row.key} className="border-border border-b last:border-b-0">
              {withKeys(row.value, (cell) => cell).map((cell) => (
                <td key={cell.key} className="px-2.5 py-1.5 align-top text-card-foreground text-sm">
                  {cell.value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ),
});

const Callout = defineComponent({
  name: "Callout",
  props: z.object({
    tone: toneSchema,
    title: z.string(),
    text: z.string(),
  }),
  description:
    // oxlint-disable-next-line t3code/no-untranslated-copy -- model-facing prompt copy, never shown to a person
    "A highlighted note for something the reader must not miss: a risk, a blocker, a recommended next step.",
  component: ({ props }) => (
    <div className={cn("rounded-lg border px-3 py-2", TONE_CLASS[props.tone])}>
      <div className="font-medium text-sm">{props.title}</div>
      <p className="text-sm leading-6 opacity-90">{props.text}</p>
    </div>
  ),
});

const Code = defineComponent({
  name: "Code",
  props: z.object({
    code: z.string(),
    language: z.string().optional(),
  }),
  description:
    // oxlint-disable-next-line t3code/no-untranslated-copy -- model-facing prompt copy, never shown to a person
    "A short code or command snippet. Prefer a plain fenced code block in your reply for anything longer than a few lines.",
  component: ({ props }) => (
    <pre className="overflow-x-auto rounded-lg border border-border bg-muted/48 p-2.5 text-xs leading-5">
      <code className="font-mono">{props.code}</code>
    </pre>
  ),
});

const ContentChild = z.union([
  Text.ref,
  Heading.ref,
  Badge.ref,
  Stat.ref,
  Stats.ref,
  Table.ref,
  Callout.ref,
  Code.ref,
]);

const Card = defineComponent({
  name: "Card",
  props: z.object({
    title: z.string(),
    children: z.array(ContentChild),
  }),
  description:
    // oxlint-disable-next-line t3code/no-untranslated-copy -- model-facing prompt copy, never shown to a person
    "A titled group of content. Use one Card per topic so a long answer becomes scannable sections.",
  component: ({ props, renderNode }) => (
    <section className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
      <h3 className="font-medium text-card-foreground text-sm leading-5">{props.title}</h3>
      {renderNode(props.children)}
    </section>
  ),
});

const Stack = defineComponent({
  name: "Stack",
  props: z.object({
    children: z.union([z.array(ContentChild), Card.ref]),
    direction: z.enum(["column", "row"]).optional(),
  }),
  description:
    // oxlint-disable-next-line t3code/no-untranslated-copy -- model-facing prompt copy, never shown to a person
    'The answer container. Put Cards, Text, Tables and Callouts in children. direction "row" lays them side by side, "column" (default) stacks them.',
  component: ({ props, renderNode }) => (
    <div
      className={cn(
        "flex gap-2",
        props.direction === "row" ? "flex-row flex-wrap items-stretch" : "flex-col",
      )}
    >
      {renderNode(props.children)}
    </div>
  ),
});

export const openUiLibrary = createLibrary({
  componentGroups: [
    { components: ["Stack", "Card"], name: "Layout" },
    { components: ["Heading", "Text", "Badge"], name: "Prose" },
    { components: ["Stats", "Stat", "Table", "Callout", "Code"], name: "Data" },
  ],
  components: [Stack, Card, Heading, Text, Badge, Stats, Stat, Table, Callout, Code],
  id: "t3-chat-openui",
  root: "Stack",
});
