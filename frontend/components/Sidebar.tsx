"use client";

import React, { useRef, useState } from "react";
import type { ChatSession } from "../app/chat/page";
import Link from "next/link";
import { AUTHOR, REPO_URL } from "../lib/site";
import ThemeToggle from "./ThemeToggle";
import { IconGithub, IconLayers, IconLink, IconPlus, IconSidebar, IconText, IconTrash, IconUpload, IconX } from "./Icons";

export type DocumentItem = {
  id: number;
  filename: string;
  media_type: string;
  file_size_bytes?: number;
  chunk_count?: number;
  status?: string;
  created_at: string;
};

export const ACCEPTED_TYPES = ".pdf,.docx,.pptx,.txt,.md,.csv";
const DAY_MS = 24 * 60 * 60 * 1000;

interface SidebarProps {
  docs: DocumentItem[];
  docsLoaded: boolean;
  selectedDocIds: number[];
  onToggleDoc: (id: number) => void;
  onSelectAll: () => void;
  onUpload: (file: File) => Promise<void>;
  onDeleteDoc: (id: number) => Promise<void>;
  onDeleteAll: (ids: number[]) => Promise<void>;
  onOpenDriveModal: () => void;
  onLoadSampleDoc: () => void;
  onInspectDoc: (doc: DocumentItem) => void;
  onQuickAsk: (prompt: string) => void;
  uploading: boolean;
  uploadStatus: string;
  sessions: ChatSession[];
  activeSessionId: string | null;
  onNewChat: () => void;
  onSwitchSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export function formatBytes(bytes?: number): string {
  if (!bytes) return "0 KB";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${parseFloat((bytes / Math.pow(1024, i)).toFixed(1))} ${units[i]}`;
}

function fileExt(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  return ["pdf", "docx", "doc", "pptx", "ppt", "md", "csv", "txt"].includes(ext) ? ext : "txt";
}

function relativeTime(ts: number): string {
  const mins = Math.floor((Date.now() - ts) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  return hours < 24 ? `${hours}h ago` : `${Math.floor(hours / 24)}d ago`;
}

function expiresIn(createdAt: number): string {
  const left = DAY_MS - (Date.now() - createdAt);
  if (left <= 0) return "expiring";
  const h = Math.floor(left / 3600000);
  return h > 0 ? `${h}h left` : `${Math.max(1, Math.floor(left / 60000))}m left`;
}

export default function Sidebar(props: SidebarProps) {
  const {
    docs, docsLoaded, selectedDocIds, onToggleDoc, onSelectAll, onUpload, onDeleteDoc, onDeleteAll,
    onOpenDriveModal, onLoadSampleDoc, onInspectDoc, onQuickAsk, uploading, uploadStatus,
    sessions, activeSessionId, onNewChat, onSwitchSession, onDeleteSession,
    onCollapse, isMobileOpen, onCloseMobile,
  } = props;
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const allSelected = docs.length > 0 && selectedDocIds.length === docs.length;

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onUpload(file);
  };

  return (
    <>
      {isMobileOpen && <div className="scrim" onClick={onCloseMobile} />}

      <aside className={`sidebar ${isMobileOpen ? "is-open" : ""}`} aria-label="Sources and chats">
        <div className="sidebar-top">
          <Link href="/" className="wordmark" style={{ textDecoration: "none", color: "inherit" }}>DocuSphere</Link>
          <span className="sidebar-tools">
            <ThemeToggle />
            <button className="icon-btn only-desktop" onClick={onCollapse} aria-label="Hide sidebar" title="Hide sidebar">
              <IconSidebar />
            </button>
            <button className="icon-btn only-mobile" onClick={onCloseMobile} aria-label="Close menu">
              <IconX />
            </button>
          </span>
        </div>

        <button className="btn btn-primary btn-block" onClick={onNewChat}>
          <IconPlus /> New chat
        </button>

        <div className="sidebar-scroll">
          {/* Sources */}
          <section
            className={`side-section ${dragging ? "is-dragging" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false); }}
            onDrop={handleDrop}
          >
            <div className="side-heading">
              <h2>Sources <span className="count">{docs.length}</span></h2>
              {docs.length > 0 && (
                <button className="link-btn" onClick={onSelectAll}>
                  {allSelected ? "Clear" : "Select all"}
                </button>
              )}
            </div>

            <input
              ref={fileInput}
              type="file"
              accept={ACCEPTED_TYPES}
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUpload(file);
                e.target.value = "";
              }}
            />

            {uploading ? (
              <div className="upload-progress" role="status">
                <span className="spinner" />
                <span className="truncate">{uploadStatus || "Processing…"}</span>
              </div>
            ) : (
              <div className="add-row">
                <button className="btn btn-quiet" onClick={() => fileInput.current?.click()}>
                  <IconUpload /> Upload
                </button>
                <button className="btn btn-quiet" onClick={onOpenDriveModal}>
                  <IconLink /> Drive link
                </button>
              </div>
            )}
            {dragging && <div className="drop-hint">Drop to add this file</div>}

            {!docsLoaded ? (
              <div className="skeleton-list" aria-hidden="true">
                <span /><span /><span />
              </div>
            ) : docs.length === 0 ? (
              <div className="side-empty">
                <p>No sources yet. Drop a PDF, Word, PowerPoint, Markdown or text file here.</p>
                <button className="link-btn" onClick={onLoadSampleDoc} disabled={uploading}>
                  Try a sample document
                </button>
              </div>
            ) : (
              <ul className="doc-list">
                {docs.map((doc) => {
                  const selected = selectedDocIds.includes(doc.id);
                  return (
                    <li key={doc.id} className={`doc-row ${selected ? "is-selected" : ""}`}>
                      <label className="doc-main">
                        <input type="checkbox" checked={selected} onChange={() => onToggleDoc(doc.id)} />
                        <span className={`ext ext-${fileExt(doc.filename)}`}>{fileExt(doc.filename)}</span>
                        <span className="doc-text">
                          <span className="doc-name" title={doc.filename}>{doc.filename}</span>
                          <span className="doc-meta">
                            {doc.chunk_count ?? 0} passages · {formatBytes(doc.file_size_bytes)}
                          </span>
                        </span>
                      </label>
                      <div className="row-actions">
                        <button className="icon-btn sm" onClick={() => onQuickAsk(`Summarize the main points of ${doc.filename}.`)} aria-label={`Summarize ${doc.filename}`} title="Summarize">
                          <IconText size={14} />
                        </button>
                        <button className="icon-btn sm" onClick={() => onInspectDoc(doc)} aria-label={`View passages of ${doc.filename}`} title="View passages">
                          <IconLayers size={14} />
                        </button>
                        <button
                          className="icon-btn sm danger"
                          aria-label={`Delete ${doc.filename}`}
                          title="Delete"
                          onClick={() => {
                            if (confirm(`Delete "${doc.filename}"? This can't be undone.`)) onDeleteDoc(doc.id);
                          }}
                        >
                          <IconTrash size={14} />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {docs.length > 0 && (
              <p className="scope-note">
                {selectedDocIds.length === 0
                  ? "Answers draw on all sources."
                  : `Answers draw on ${selectedDocIds.length} selected source${selectedDocIds.length > 1 ? "s" : ""}.`}
                {selectedDocIds.length > 0 && (
                  <button
                    className="link-btn danger"
                    onClick={() => {
                      const n = selectedDocIds.length;
                      if (confirm(`Delete ${n} selected source${n > 1 ? "s" : ""}? This can't be undone.`)) onDeleteAll(selectedDocIds);
                    }}
                  >
                    Delete selected
                  </button>
                )}
              </p>
            )}
          </section>

          {/* Chats */}
          <section className="side-section">
            <div className="side-heading">
              <h2>Chats <span className="count">{sessions.length}</span></h2>
            </div>
            {sessions.length === 0 ? (
              <p className="side-empty">Your conversations will appear here.</p>
            ) : (
              <ul className="chat-list">
                {sessions.map((s) => (
                  <li key={s.id} className={`chat-row ${s.id === activeSessionId ? "is-active" : ""}`}>
                    <button className="chat-main" onClick={() => onSwitchSession(s.id)} aria-current={s.id === activeSessionId}>
                      <span className="chat-title">{s.title}</span>
                      <span className="chat-meta">{relativeTime(s.lastUpdatedAt)} · {expiresIn(s.createdAt)}</span>
                    </button>
                    <button
                      className="icon-btn sm danger row-actions"
                      aria-label={`Delete chat ${s.title}`}
                      title="Delete chat"
                      onClick={() => {
                        if (confirm("Delete this chat and any files only it uses?")) onDeleteSession(s.id);
                      }}
                    >
                      <IconTrash size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <footer className="sidebar-foot">
          Chats and files are deleted after 24 hours. Chats stay in this browser.
          <a className="sidebar-credit" href={REPO_URL} target="_blank" rel="noreferrer">
            <IconGithub size={14} /> Made by {AUTHOR.name}
          </a>
        </footer>
      </aside>
    </>
  );
}
