"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useState, useEffect, useRef } from "react";
import { MessageBubble } from "./message-bubble";
import { SuggestedQuestions } from "./suggested-questions";
import { ChatInput } from "./chat-input";
import { FREE_MESSAGE_LIMIT } from "../lib/message-limit";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface ChatPageProps {
  initialQuestion?: string | null;
  checkupResults?: { score: number; weakAreas: string[] } | null;
}

export function ChatPage({ initialQuestion, checkupResults }: ChatPageProps) {
  const [input, setInput] = useState(initialQuestion ?? "");
  const [userMessageCount, setUserMessageCount] = useState(0);
  const [isGated, setIsGated] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const hasSentInitial = useRef(false);

  const { messages, sendMessage, status, error } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/chat",
      body: { checkupResults },
    }),
    onError: (err) => {
      // Check if it's a message limit error
      if (err.message?.includes("message_limit") || err.message?.includes("403")) {
        setIsGated(true);
      }
    },
  });

  const isLoading = status === "submitted" || status === "streaming";
  const messagesRemaining = FREE_MESSAGE_LIMIT - userMessageCount;

  // Auto-send initial question from URL param
  useEffect(() => {
    if (initialQuestion && !hasSentInitial.current && messages.length === 0) {
      hasSentInitial.current = true;
      sendMessage({ text: initialQuestion });
      setInput("");
      setUserMessageCount((c) => c + 1);
    }
  }, [initialQuestion, messages.length, sendMessage]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  function handleSend() {
    if (!input.trim() || isLoading || isGated) return;
    sendMessage({ text: input });
    setInput("");
    setUserMessageCount((c) => c + 1);
  }

  function handleSuggestedQuestion(question: string) {
    setInput(question);
    sendMessage({ text: question });
    setInput("");
    setUserMessageCount((c) => c + 1);
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      {/* Messages area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6">
        <div className="mx-auto max-w-3xl">
          {messages.length === 0 && !isLoading && (
            <SuggestedQuestions onSelect={handleSuggestedQuestion} />
          )}

          {messages.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))}

          {/* Typing indicator */}
          {status === "submitted" && (
            <div className="mb-4 flex justify-start">
              <div className="flex items-center gap-1.5 rounded-2xl bg-muted px-4 py-2.5">
                <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/50 [animation-delay:0ms]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/50 [animation-delay:150ms]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/50 [animation-delay:300ms]" />
              </div>
            </div>
          )}

          {/* Message limit warning */}
          {!isGated && messagesRemaining > 0 && messagesRemaining <= 2 && userMessageCount > 0 && (
            <div className="mb-4 flex justify-center">
              <div className="flex items-center gap-2 rounded-full bg-amber-50 px-4 py-2 text-xs text-amber-700 dark:bg-amber-950/30 dark:text-amber-400">
                <AlertCircle className="h-3.5 w-3.5" />
                {messagesRemaining} message{messagesRemaining !== 1 ? "s" : ""} remaining. Sign up
                for unlimited access.
              </div>
            </div>
          )}

          {/* Signup gate */}
          {isGated && (
            <div className="mb-4 flex justify-center">
              <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card p-6 text-center">
                <AlertCircle className="h-8 w-8 text-brand-600 dark:text-brand-400" />
                <p className="text-sm font-medium text-foreground">
                  Sign up to continue the conversation and save your results
                </p>
                <Button size="sm" render={<Link href="/login" />}>
                  Create free account
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Input area */}
      {!isGated && (
        <ChatInput
          input={input}
          onInputChange={setInput}
          onSend={handleSend}
          isLoading={isLoading}
        />
      )}
    </div>
  );
}
