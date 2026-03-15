"use client";

import { ExternalLink, BookOpen } from "lucide-react";

interface Source {
  title: string;
  url: string;
  preview: string;
}

interface SourceCardProps {
  source: Source;
}

export function SourceCard({ source }: SourceCardProps) {
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group block rounded-lg border border-border bg-card p-3 transition-colors hover:border-brand-400 hover:bg-accent/50"
    >
      <div className="flex items-start gap-2">
        <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium leading-tight text-foreground group-hover:text-brand-600 dark:group-hover:text-brand-400">
            {source.title}
          </p>
          {source.preview && (
            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
              {source.preview}
            </p>
          )}
          <span className="mt-1.5 inline-flex items-center gap-1 text-xs text-brand-600 dark:text-brand-400">
            Read on CFPB
            <ExternalLink className="h-3 w-3" />
          </span>
        </div>
      </div>
    </a>
  );
}

interface SourceCardsProps {
  sources: Source[];
}

export function SourceCards({ sources }: SourceCardsProps) {
  // Deduplicate by URL
  const uniqueSources = sources.filter(
    (s, i, arr) => arr.findIndex((x) => x.url === s.url) === i
  );

  if (uniqueSources.length === 0) return null;

  return (
    <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
      {uniqueSources.map((source) => (
        <div key={source.url} className="w-64 shrink-0">
          <SourceCard source={source} />
        </div>
      ))}
    </div>
  );
}
