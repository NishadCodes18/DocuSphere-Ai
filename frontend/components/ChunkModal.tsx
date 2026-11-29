"use client";

import React, { useEffect, useState } from "react";
import Modal from "./Modal";
import { IconSearch } from "./Icons";
import { API } from "../lib/api";

interface ChunkItem {
  id: string;
  chunk_index: number;
  page_number?: number;
  slide_number?: number;
  content: string;
}

interface ChunkModalProps {
  documentId: number;
  filename: string;
  onClose: () => void;
}

export default function ChunkModal({ documentId, filename, onClose }: ChunkModalProps) {
  const [chunks, setChunks] = useState<ChunkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError("");
    fetch(`${API}/documents/${documentId}/chunks`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`Status ${res.status}`))))
      .then((data) => setChunks(data.chunks || []))
      .catch(() => setError("Couldn't load passages for this file."))
      .finally(() => setLoading(false));
  }, [documentId]);

  const q = query.trim().toLowerCase();
  const shown = q ? chunks.filter((c) => c.content.toLowerCase().includes(q)) : chunks;

  const copy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <Modal
      title={filename}
      subtitle={loading ? "Loading passages…" : `${chunks.length} indexed passage${chunks.length === 1 ? "" : "s"}`}
      onClose={onClose}
      size="lg"
    >
      <div className="search-field">
        <IconSearch size={15} />
        <input
          type="search"
          placeholder="Find text in this file"
          aria-label="Find text in this file"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {q && <span className="search-count">{shown.length}</span>}
      </div>
      <div className="modal-scroll">
        {loading ? (
          <div className="skeleton-list tall" aria-hidden="true"><span /><span /><span /></div>
        ) : error ? (
          <p className="form-error">{error}</p>
        ) : shown.length === 0 ? (
          <p className="muted center">{q ? "No passages match." : "This file has no indexed passages."}</p>
        ) : (
          <ol className="passages">
            {shown.map((c) => (
              <li key={c.id}>
                <div className="passage-meta">
                  <span>#{c.chunk_index + 1}</span>
                  {c.page_number ? <span>Page {c.page_number}</span> : c.slide_number ? <span>Slide {c.slide_number}</span> : null}
                  <button className="link-btn" onClick={() => copy(c.id, c.content)}>
                    {copiedId === c.id ? "Copied" : "Copy"}
                  </button>
                </div>
                <p>{c.content}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Modal>
  );
}
