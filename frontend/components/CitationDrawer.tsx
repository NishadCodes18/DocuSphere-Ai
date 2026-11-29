"use client";

import React, { useEffect, useState } from "react";
import { IconCheck, IconCopy, IconX } from "./Icons";

export type CitationItem = {
  id: number | string;
  chunk_id: number | string;
  document_id: number;
  filename: string;
  location: string;
  score: number;
  rrf_score?: number;
  cosine_sim?: number;
  preview: string;
  full_content: string;
  url?: string;
  source_type?: string;
};

interface CitationDrawerProps {
  citation: CitationItem | null;
  onClose: () => void;
}

export default function CitationDrawer({ citation, onClose }: CitationDrawerProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!citation) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [citation, onClose]);

  if (!citation) return null;

  const copy = () => {
    navigator.clipboard.writeText(citation.full_content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <>
      <div className="scrim drawer-scrim" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={`Source ${citation.id}`}>
        <header className="drawer-head">
          <span className="cite-num lg">{citation.id}</span>
          <div className="drawer-title">
            <h2 title={citation.filename}>{citation.filename}</h2>
            <p>
              {citation.location}
              {typeof citation.score === "number" && <> · {citation.score}% match</>}
            </p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close source">
            <IconX />
          </button>
        </header>

        <blockquote className="passage">{citation.full_content}</blockquote>

        <footer className="drawer-foot">
          <button className="btn btn-ghost" onClick={copy}>
            {copied ? <><IconCheck /> Copied</> : <><IconCopy /> Copy passage</>}
          </button>
          {citation.url && (
            <a className="btn btn-ghost" href={citation.url} target="_blank" rel="noopener noreferrer">Open page</a>
          )}
        </footer>
      </aside>
    </>
  );
}
