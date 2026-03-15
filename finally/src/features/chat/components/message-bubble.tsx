"use client";

import type { UIMessage } from "ai";
import { SourceCards } from "./source-card";
import { Loader2, AlertTriangle } from "lucide-react";

interface MessageBubbleProps {
  message: UIMessage;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === "user";

  return (
    <div
      className={`flex ${isUser ? "justify-end" : "justify-start"} mb-4`}
    >
      <div
        className={`max-w-[85%] sm:max-w-[75%] ${
          isUser
            ? "rounded-2xl rounded-br-md bg-brand-600 px-4 py-2.5 text-white dark:bg-brand-500"
            : "space-y-2"
        }`}
      >
        {message.parts.map((part, i) => {
          if (part.type === "text") {
            if (isUser) {
              return (
                <p key={i} className="text-sm leading-relaxed">
                  {part.text}
                </p>
              );
            }
            return (
              <div
                key={i}
                className="prose prose-sm dark:prose-invert max-w-none text-foreground"
                dangerouslySetInnerHTML={{
                  __html: formatMarkdown(part.text),
                }}
              />
            );
          }

          // AI SDK v6: tool parts have type `tool-${toolName}` with state directly on the part
          if (part.type.startsWith("tool-") || part.type === "dynamic-tool") {
            const toolPart = part as unknown as {
              type: string;
              toolName?: string;
              toolCallId: string;
              state: string;
              input?: unknown;
              output?: unknown;
            };

            const toolName =
              toolPart.toolName ?? part.type.replace("tool-", "");

            // Loading state
            if (
              toolPart.state === "input-streaming" ||
              toolPart.state === "input-available"
            ) {
              return (
                <div
                  key={i}
                  className="flex items-center gap-2 rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground"
                >
                  <Loader2 className="h-3 w-3 animate-spin" />
                  {toolName === "searchCfpbKnowledge"
                    ? "Searching CFPB knowledge base..."
                    : "Looking up complaints..."}
                </div>
              );
            }

            // Result state
            if (toolPart.state === "output-available" && toolPart.output) {
              if (toolName === "searchCfpbKnowledge") {
                const results = toolPart.output as Array<{
                  text: string;
                  similarity: number;
                  source: { title: string; url: string; preview: string };
                }>;
                return (
                  <SourceCards
                    key={i}
                    sources={results.map((r) => r.source)}
                  />
                );
              }

              if (toolName === "lookupComplaints") {
                const data = toolPart.output as {
                  totalComplaints: number;
                  recentComplaints: Array<{
                    product: string;
                    issue: string;
                    narrative?: string;
                    date: string;
                    companyResponse: string;
                    timely: string;
                  }>;
                };
                return (
                  <div
                    key={i}
                    className="rounded-lg border border-border bg-card p-3"
                  >
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <AlertTriangle className="h-4 w-4 text-amber-500" />
                      {data.totalComplaints.toLocaleString()} complaints on
                      file
                    </div>
                    {data.recentComplaints.length > 0 && (
                      <ul className="mt-2 space-y-1">
                        {data.recentComplaints.slice(0, 3).map((c, idx) => (
                          <li
                            key={idx}
                            className="text-xs text-muted-foreground"
                          >
                            <span className="font-medium text-foreground">
                              {c.product}
                            </span>{" "}
                            &mdash; {c.issue} ({c.date})
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              }
            }
          }

          return null;
        })}
      </div>
    </div>
  );
}

/**
 * Simple markdown formatting for assistant responses.
 * Handles bold, links, and basic list items.
 */
function formatMarkdown(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(
      /\[(.*?)\]\((.*?)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-brand-600 dark:text-brand-400 underline">$1</a>'
    )
    .replace(/^- (.+)$/gm, "<li>$1</li>")
    .replace(
      /(<li>.*<\/li>\n?)+/g,
      '<ul class="list-disc pl-4 space-y-1">$&</ul>'
    )
    .replace(/\n\n/g, "</p><p>")
    .replace(/\n/g, "<br />");
}
