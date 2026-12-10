import { AlertTriangle, Lightbulb, ShieldCheck } from "lucide-react";

import type { BlogBlock } from "@/lib/blog";
import { cn } from "@/lib/utils";
import { InlineText } from "@/components/blog/InlineText";

interface BlogArticleContentProps {
  blocks: readonly BlogBlock[];
}

const CALLOUT_STYLES = {
  tip: {
    icon: Lightbulb,
    container: "border-border bg-card",
    iconWrap: "bg-accent text-accent-foreground",
  },
  privacy: {
    icon: ShieldCheck,
    container: "border-primary/25 bg-accent/50",
    iconWrap: "bg-primary text-primary-foreground",
  },
  warning: {
    icon: AlertTriangle,
    container: "border-destructive/30 bg-destructive/5",
    iconWrap: "bg-destructive/15 text-destructive",
  },
} as const;

/** Renders typed editorial blocks for a Maskit privacy guide article. */
export function BlogArticleContent({ blocks }: BlogArticleContentProps) {
  return (
    <div className="space-y-6 text-base leading-7 text-muted-foreground sm:text-[17px] sm:leading-8">
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          const HeadingTag = block.level === 2 ? "h2" : "h3";
          return (
            <HeadingTag
              key={block.id}
              id={block.id}
              className={cn(
                "scroll-mt-24 font-heading font-semibold tracking-tight text-foreground",
                block.level === 2
                  ? "pt-6 text-2xl sm:text-[1.75rem]"
                  : "pt-3 text-xl"
              )}
            >
              {block.text}
            </HeadingTag>
          );
        }

        if (block.type === "paragraph") {
          return (
            <p key={index} className="text-pretty">
              <InlineText text={block.text} />
            </p>
          );
        }

        if (block.type === "list") {
          const ListTag = block.ordered ? "ol" : "ul";
          return (
            <ListTag
              key={index}
              className={cn(
                "space-y-3 rounded-xl border border-border bg-card p-5 sm:p-6",
                block.ordered ? "list-decimal pl-9 sm:pl-10" : "list-disc pl-8 sm:pl-9"
              )}
            >
              {block.items.map((item) => (
                <li key={item.text} className="leading-7">
                  {item.title ? (
                    <span className="font-medium text-foreground">
                      {item.title}:{" "}
                    </span>
                  ) : null}
                  <span>
                    <InlineText text={item.text} />
                  </span>
                </li>
              ))}
            </ListTag>
          );
        }

        if (block.type === "callout") {
          const style = CALLOUT_STYLES[block.variant];
          const Icon = style.icon;
          return (
            <aside
              key={index}
              className={cn(
                "flex items-start gap-3.5 rounded-xl border p-5 shadow-xs",
                style.container
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
                  style.iconWrap
                )}
              >
                <Icon className="size-4" />
              </span>
              <div className="space-y-1 text-[15px] leading-6">
                <p className="font-heading font-semibold text-foreground">
                  {block.title}
                </p>
                <p className="text-muted-foreground">
                  <InlineText text={block.text} />
                </p>
              </div>
            </aside>
          );
        }

        if (block.type === "table") {
          return (
            <div
              key={index}
              className="overflow-x-auto rounded-xl border border-border bg-card shadow-xs"
            >
              <table className="w-full border-collapse text-left text-sm sm:text-[15px]">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    {block.headers.map((header) => (
                      <th
                        key={header}
                        scope="col"
                        className="px-4 py-3 font-heading font-semibold text-foreground"
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {block.rows.map((row) => (
                    <tr key={row[0]}>
                      {row.map((cell, cellIdx) => (
                        <td
                          key={`${row[0]}-${cellIdx}`}
                          className={cn(
                            "px-4 py-3 align-top leading-6",
                            cellIdx === 0
                              ? "font-medium text-foreground"
                              : "text-muted-foreground"
                          )}
                        >
                          <InlineText text={cell} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        return null;
      })}
    </div>
  );
}
