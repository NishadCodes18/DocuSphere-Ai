"use client";

import React, { useEffect, useRef, useState } from "react";
import type { CitationItem } from "./CitationDrawer";
import MarkdownRenderer from "./MarkdownRenderer";
import { ACCEPTED_TYPES } from "./Sidebar";
import {
  IconArrowUp, IconCheck, IconCopy, IconDownload, IconEraser, IconGlobe, IconGrad,
  IconLink, IconMenu, IconSidebar, IconUpload,
} from "./Icons";

export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: CitationItem[];
  isStreaming?: boolean;
};

interface ChatViewProps {
  messages: Message[];
  onSendMessage: (text: string) => Promise<void>;
  onSelectCitation: (citation: CitationItem) => void;
  onClearChat: () => void;
  isStreaming: boolean;
  selectedDocCount: number;
  totalDocCount: number;
  docsLoaded: boolean;
  enableWebSearch: boolean;
  onToggleWebSearch: (val: boolean) => void;
  onOpenExamModal: () => void;
  sidebarCollapsed: boolean;
  onExpandSidebar: () => void;
  onOpenMobileSidebar: () => void;
  onUpload: (file: File) => Promise<void>;
  onOpenDrive: () => void;
  onLoadSample: () => void;
  uploading: boolean;
}

const STARTERS = [
  { label: "Summarize the key points", prompt: "Give me a concise summary of the key points, with citations." },
  { label: "Explain the method step by step", prompt: "Explain the method or procedure described, step by step." },
  { label: "What evidence does it rely on?", prompt: "What data, sources or evidence does the document rely on, and how strong is it?" },
  { label: "Ask me 5 viva questions", prompt: "Ask me 5 likely viva questions on this material, each with a short model answer." },
];

export default function ChatView(props: ChatViewProps) {
  const {
    messages, onSendMessage, onSelectCitation, onClearChat, isStreaming, selectedDocCount, totalDocCount,
    docsLoaded, enableWebSearch, onToggleWebSearch, onOpenExamModal, sidebarCollapsed, onExpandSidebar,
    onOpenMobileSidebar, onUpload, onOpenDrive, onLoadSample, uploading,
  } = props;
  const [input, setInput] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    // empty: let rows={1} decide; measuring before styles load gave a 200px box
    if (!input) { el.style.height = ""; return; }
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [input]);

  const send = (text = input) => {
    const trimmed = text.trim();
    if (!trimmed || isStreaming) return;
    setInput("");
    onSendMessage(trimmed);
  };

  const copy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const exportMarkdown = () => {
    const lines = [`# DocuSphere notes`, `_${new Date().toLocaleString()}_`, ""];
    messages.forEach((m) => {
      if (m.role === "user") {
        lines.push(`## ${m.content}`, "");
      } else {
        lines.push(m.content, "");
        if (m.citations?.length) {
          lines.push("**Sources**", ...m.citations.map((c) => `- [${c.id}] ${c.filename}, ${c.location}`), "");
        }
      }
    });
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/markdown" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `docusphere-notes-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const scopeLabel =
    totalDocCount === 0
      ? "No sources"
      : selectedDocCount === 0
        ? totalDocCount === 1 ? "1 source" : totalDocCount === 2 ? "Both sources" : `All ${totalDocCount} sources`
        : `${selectedDocCount} of ${totalDocCount} sources`;

  const lastIsEmptyStream = isStreaming && messages[messages.length - 1]?.content === "";

  return (
    <main className="main">
      <header className="topbar">
        <div className="topbar-left">
          <button className="icon-btn only-mobile" onClick={onOpenMobileSidebar} aria-label="Open sources and chats">
            <IconMenu />
          </button>
          {sidebarCollapsed && (
            <button className="icon-btn only-desktop" onClick={onExpandSidebar} aria-label="Show sidebar" title="Show sidebar">
              <IconSidebar />
            </button>
          )}
          <span className="scope-label">{scopeLabel}</span>
        </div>
        <div className="topbar-right">
          <button className="btn btn-ghost" onClick={onOpenExamModal} disabled={totalDocCount === 0} title={totalDocCount === 0 ? "Add a source first" : undefined}>
            <IconGrad /> <span className="hide-sm">Practice questions</span>
          </button>
          {messages.length > 0 && (
            <>
              <button className="icon-btn" onClick={exportMarkdown} aria-label="Export chat as Markdown" title="Export as Markdown">
                <IconDownload />
              </button>
              <button
                className="icon-btn"
                onClick={() => { if (confirm("Clear this conversation?")) onClearChat(); }}
                aria-label="Clear conversation"
                title="Clear conversation"
              >
                <IconEraser />
              </button>
            </>
          )}
        </div>
      </header>

      <div className="thread" ref={scrollRef}>
        <div className="thread-inner">
          {messages.length === 0 ? (
            <div className="welcome">
              {docsLoaded && totalDocCount === 0 ? (
                <>
                  <h1>Start with a document.</h1>
                  <p className="lede">
                    Upload a PDF, Word, PowerPoint or Markdown file. Every answer links back to the page or slide it came from.
                  </p>
                  <input
                    ref={fileInput}
                    type="file"
                    accept={ACCEPTED_TYPES}
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onUpload(f);
                      e.target.value = "";
                    }}
                  />
                  <div className="welcome-actions">
                    <button className="btn btn-primary" onClick={() => fileInput.current?.click()} disabled={uploading}>
                      <IconUpload /> {uploading ? "Uploading…" : "Upload a file"}
                    </button>
                    <button className="btn btn-ghost" onClick={onOpenDrive}><IconLink /> Google Drive link</button>
                    <button className="link-btn" onClick={onLoadSample} disabled={uploading}>or try a sample file</button>
                  </div>
                  <p className="fine">Files up to 20 MB. You can also ask a general question below.</p>
                </>
              ) : (
                <>
                  <h1>What do you want to know?</h1>
                  <p className="lede">Ask about your sources. Answers cite the exact passage, so you can check them.</p>
                  <ul className="starters">
                    {STARTERS.map((s) => (
                      <li key={s.label}>
                        <button onClick={() => send(s.prompt)} disabled={isStreaming}>{s.label}</button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          ) : (
            messages.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="msg msg-user">
                  <p>{m.content}</p>
                </div>
              ) : (
                <article key={m.id} className="msg msg-ai" aria-busy={m.isStreaming}>
                  {m.content ? (
                    <MarkdownRenderer content={m.content} citations={m.citations} onSelectCitation={onSelectCitation} />
                  ) : (
                    m.isStreaming && <p className="thinking">Reading your sources<span className="dots" /></p>
                  )}

                  {!m.isStreaming && m.citations && m.citations.length > 0 && (
                    <div className="sources">
                      <h3>Sources</h3>
                      <ol>
                        {m.citations.map((c) => (
                          <li key={c.id}>
                            <button onClick={() => onSelectCitation(c)}>
                              <span className="cite-num">{c.id}</span>
                              <span className="src-name">{c.filename}</span>
                              <span className="src-loc">{c.location}</span>
                            </button>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {!m.isStreaming && m.content && (
                    <div className="msg-actions">
                      <button className="btn btn-tiny" onClick={() => copy(m.id, m.content)}>
                        {copiedId === m.id ? <><IconCheck size={13} /> Copied</> : <><IconCopy size={13} /> Copy</>}
                      </button>
                    </div>
                  )}
                </article>
              )
            )
          )}
          {lastIsEmptyStream && <span className="sr-only" role="status">Generating answer</span>}
        </div>
      </div>

      <div className="composer-wrap">
        <form
          className="composer"
          onSubmit={(e) => { e.preventDefault(); send(); }}
        >
          <label htmlFor="ask" className="sr-only">Ask a question</label>
          <textarea
            id="ask"
            ref={textareaRef}
            rows={1}
            value={input}
            placeholder={totalDocCount === 0 ? "Ask anything, or add a source first" : "Ask about your sources…"}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
              }
            }}
          />
          <div className="composer-bar">
            <button
              type="button"
              className={`chip ${enableWebSearch ? "is-on" : ""}`}
              aria-pressed={enableWebSearch}
              onClick={() => onToggleWebSearch(!enableWebSearch)}
              title="Also check the live web and cite it as W1, W2…"
            >
              <IconGlobe size={14} /> Web
            </button>
            <span className="composer-hint hide-sm">Enter to send · Shift+Enter for a new line</span>
            <button type="submit" className="send" disabled={!input.trim() || isStreaming} aria-label="Send">
              {isStreaming ? <span className="spinner light" /> : <IconArrowUp size={18} />}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
