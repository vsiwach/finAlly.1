"use client";

import { Info, ExternalLink, MessageCircle } from "lucide-react";

interface StepTipProps {
  tipText: string;
  cfpbArticleUrl?: string;
  onAskHelp: () => void;
}

export function StepTip({ tipText, cfpbArticleUrl, onAskHelp }: StepTipProps) {
  return (
    <div className="flex items-start gap-3 rounded-lg bg-muted/30 px-4 py-3">
      <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-muted-foreground" />
      <div className="flex-1 space-y-2">
        <p className="text-sm text-muted-foreground">{tipText}</p>
        <div className="flex flex-wrap items-center gap-3">
          {cfpbArticleUrl && (
            <a
              href={cfpbArticleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Learn more
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
          <button
            onClick={onAskHelp}
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            <MessageCircle className="h-3 w-3" />
            Ask about this
          </button>
        </div>
      </div>
    </div>
  );
}
