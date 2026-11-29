"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import Sidebar, { DocumentItem } from "../../components/Sidebar";
import ChatView, { Message } from "../../components/ChatView";
import CitationDrawer, { CitationItem } from "../../components/CitationDrawer";
import ChunkModal from "../../components/ChunkModal";
import DriveModal from "../../components/DriveModal";
import ExamModal from "../../components/ExamModal";
import { API } from "../../lib/api";

// ---------------------------------------------------------------------------
// Session & chat storage
// ---------------------------------------------------------------------------
const SESSIONS_STORAGE_KEY = "docusphere_sessions_v2";
const ACTIVE_SESSION_KEY = "docusphere_active_session";
const TTL_24_HOURS = 24 * 60 * 60 * 1000;

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function getBrowserSessionId(): string {
  if (typeof window === "undefined") return "";
  const key = "docusphere_browser_session";
  try {
    let id = sessionStorage.getItem(key);
    if (!id) {
      id = generateId();
      sessionStorage.setItem(key, id);
    }
    return id;
  } catch {
    return generateId();
  }
}

export type ChatSession = {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  lastUpdatedAt: number;
  documentIds: number[];
  browserSessionId: string;
};

type SessionStore = {
  sessions: ChatSession[];
  version: number;
};

function loadSessionStore(): SessionStore {
  if (typeof window === "undefined") return { sessions: [], version: 1 };
  try {
    const raw = localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (!raw) return { sessions: [], version: 1 };
    return JSON.parse(raw) as SessionStore;
  } catch {
    return { sessions: [], version: 1 };
  }
}

function saveSessionStore(store: SessionStore) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(store));
  } catch (e) {
    console.error("Failed to persist sessions:", e);
  }
}

async function purgeExpiredSessions(store: SessionStore): Promise<SessionStore> {
  const now = Date.now();
  const expired = store.sessions.filter(s => now - s.createdAt > TTL_24_HOURS);
  const valid = store.sessions.filter(s => now - s.createdAt <= TTL_24_HOURS);

  // 1. Clean up by browserSessionId
  const expiredBrowserSessions = [...new Set(expired.map(s => s.browserSessionId))];
  for (const bsid of expiredBrowserSessions) {
    try {
      await fetch(`${API}/documents/cleanup-session?session_id=${encodeURIComponent(bsid)}`, {
        method: "DELETE",
      });
    } catch (e) {
      console.warn(`[DocuSphere] Backend session cleanup failed for ${bsid}:`, e);
    }
  }

  // 2. Clean up specific document IDs associated with expired sessions
  const validDocIds = new Set(valid.flatMap(s => s.documentIds || []));
  const expiredDocIds = expired.flatMap(s => s.documentIds || []).filter(id => !validDocIds.has(id));
  for (const docId of new Set(expiredDocIds)) {
    try {
      await fetch(`${API}/documents/${docId}`, { method: "DELETE" });
    } catch {}
  }

  // 3. Purge any database documents older than 24 hours
  try {
    await fetch(`${API}/documents/cleanup-expired`, { method: "DELETE" });
  } catch {}

  return { ...store, sessions: valid };
}

function deriveChatTitle(messages: Message[]): string {
  const firstUser = messages.find(m => m.role === "user");
  if (!firstUser) return "New chat";
  const text = firstUser.content.trim();
  return text.length > 48 ? text.slice(0, 48) + "…" : text;
}

const SAMPLE_DOC = `# How DocuSphere answers questions

## Ingestion
Uploaded PDF, DOCX, PPTX, Markdown and text files are split into passages. Each passage keeps its page or slide number so answers can point back to it.

## Retrieval
For every question, DocuSphere runs two searches over the passages:
1. A vector search (pgvector, HNSW index) that finds passages with similar meaning.
2. A full-text keyword search (PostgreSQL tsvector) that finds exact terms.

The two ranked lists are merged with Reciprocal Rank Fusion (k = 60), so a passage that ranks well in either search rises to the top.

## Answering
The top passages are sent to the language model with an instruction to answer only from them and to cite each claim as [1], [2], and so on. If nothing relevant is found, it says so instead of guessing.

## Privacy
Chats are stored in the browser. Chats and uploaded files are deleted after 24 hours.
`;

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------
export default function Home() {
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [docsLoaded, setDocsLoaded] = useState(false);
  const [selectedDocIds, setSelectedDocIds] = useState<number[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [activeCitation, setActiveCitation] = useState<CitationItem | null>(null);
  const [inspectingDoc, setInspectingDoc] = useState<DocumentItem | null>(null);
  const [isDriveOpen, setIsDriveOpen] = useState(false);
  const [isExamOpen, setIsExamOpen] = useState(false);
  const [enableWebSearch, setEnableWebSearch] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  const browserSessionId = useRef(getBrowserSessionId());

  const activeSession = sessions.find(s => s.id === activeSessionId) ?? null;
  const activeMessages = activeSession?.messages ?? [];

  // Initialization
  useEffect(() => {
    if (!browserSessionId.current) {
      browserSessionId.current = getBrowserSessionId();
    }
    const initialize = async () => {
      let store = loadSessionStore();
      store = await purgeExpiredSessions(store);
      saveSessionStore(store);
      setSessions(store.sessions);

      const savedActiveId = localStorage.getItem(ACTIVE_SESSION_KEY);
      if (savedActiveId && store.sessions.some(s => s.id === savedActiveId)) {
        setActiveSessionId(savedActiveId);
        const sess = store.sessions.find(s => s.id === savedActiveId);
        if (sess) setSelectedDocIds(sess.documentIds);
      }
    };
    initialize();
  }, []);

  // Periodic 24h TTL check
  useEffect(() => {
    const interval = setInterval(async () => {
      let store = loadSessionStore();
      store = await purgeExpiredSessions(store);
      saveSessionStore(store);
      const newSessions = store.sessions;
      setSessions(newSessions);
      const validIds = new Set(newSessions.map(s => s.id));
      setActiveSessionId(prev => {
        if (prev && !validIds.has(prev)) {
          localStorage.removeItem(ACTIVE_SESSION_KEY);
          return null;
        }
        return prev;
      });
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  async function loadDocs() {
    try {
      const res = await fetch(`${API}/documents`);
      if (res.ok) {
        const data = await res.json();
        setDocs(data);
      }
    } catch (err) {
      console.error("Failed to load documents:", err);
    } finally {
      setDocsLoaded(true);
    }
  }

  useEffect(() => {
    loadDocs();
  }, []);

  const showToast = (message: string, type: "success" | "error" | "info" = "info") => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  };

  const persistSessions = useCallback((updated: ChatSession[]) => {
    saveSessionStore({ sessions: updated, version: 1 });
  }, []);

  const updateSessions = useCallback((updater: (prev: ChatSession[]) => ChatSession[]) => {
    setSessions(prev => {
      const next = updater(prev);
      persistSessions(next);
      return next;
    });
  }, [persistSessions]);

  // Select a newly added document and attach it to the open chat
  const attachDoc = (newDocId: number) => {
    setSelectedDocIds(prev => prev.includes(newDocId) ? prev : [...prev, newDocId]);
    if (activeSessionId) {
      updateSessions(prev =>
        prev.map(s =>
          s.id === activeSessionId && !s.documentIds.includes(newDocId)
            ? { ...s, documentIds: [...s.documentIds, newDocId], lastUpdatedAt: Date.now() }
            : s
        )
      );
    }
  };

  const handleNewChat = () => {
    const newSession: ChatSession = {
      id: generateId(),
      title: "New chat",
      messages: [],
      createdAt: Date.now(),
      lastUpdatedAt: Date.now(),
      documentIds: selectedDocIds,
      browserSessionId: browserSessionId.current,
    };
    updateSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
    localStorage.setItem(ACTIVE_SESSION_KEY, newSession.id);
    setActiveCitation(null);
    setMobileSidebarOpen(false);
  };

  const handleSwitchSession = (sessionId: string) => {
    setActiveSessionId(sessionId);
    localStorage.setItem(ACTIVE_SESSION_KEY, sessionId);
    const sess = sessions.find(s => s.id === sessionId);
    if (sess) setSelectedDocIds(sess.documentIds);
    setActiveCitation(null);
    setMobileSidebarOpen(false);
  };

  const handleDeleteSession = async (sessionId: string) => {
    const targetSession = sessions.find(s => s.id === sessionId);
    updateSessions(prev => prev.filter(s => s.id !== sessionId));
    if (activeSessionId === sessionId) {
      setActiveSessionId(null);
      localStorage.removeItem(ACTIVE_SESSION_KEY);
    }
    // Delete files attached to this session if not used by any other session
    if (targetSession && targetSession.documentIds.length > 0) {
      const remainingDocs = new Set(
        sessions.filter(s => s.id !== sessionId).flatMap(s => s.documentIds)
      );
      const docsToPurge = targetSession.documentIds.filter(id => !remainingDocs.has(id));
      for (const id of docsToPurge) {
        try {
          await fetch(`${API}/documents/${id}`, { method: "DELETE" });
        } catch {}
      }
      setSelectedDocIds(prev => prev.filter(id => !docsToPurge.includes(id)));
      await loadDocs();
    }
    showToast("Chat deleted", "info");
  };

  const handleClearChat = () => {
    if (!activeSessionId) return;
    updateSessions(prev =>
      prev.map(s =>
        s.id === activeSessionId
          ? { ...s, messages: [], title: "New chat", lastUpdatedAt: Date.now() }
          : s
      )
    );
    setActiveCitation(null);
  };

  const closeCitation = useCallback(() => setActiveCitation(null), []);

  const handleToggleDoc = (id: number) => {
    setSelectedDocIds(prev =>
      prev.includes(id) ? prev.filter(d => d !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedDocIds.length === docs.length) {
      setSelectedDocIds([]);
    } else {
      setSelectedDocIds(docs.map(d => d.id));
    }
  };

  const handleUpload = async (file: File) => {
    if (!file || file.size === 0) {
      showToast("That file is empty.", "error");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      showToast("Files can be up to 20 MB.", "error");
      return;
    }

    setUploading(true);
    setUploadStatus(`Reading ${file.name}…`);
    const form = new FormData();
    form.append("file", file);

    try {
      const res = await fetch(
        `${API}/documents/upload?session_id=${encodeURIComponent(browserSessionId.current)}`,
        { method: "POST", body: form }
      );

      let data: any = null;
      try {
        data = await res.json();
      } catch {
        // Non-JSON response (e.g. a platform 413 HTML page or a 504 gateway timeout)
      }

      if (!res.ok) {
        let errorMsg = data?.detail;
        if (!errorMsg) {
          if (res.status === 413) {
            errorMsg = "That file is too large for the server (about 4.5 MB max here). Try a smaller file.";
          } else if (res.status === 504) {
            errorMsg = "Processing timed out. Try a smaller document.";
          } else {
            errorMsg = `Upload failed (${res.status}).`;
          }
        }
        showToast(errorMsg, "error");
      } else {
        await loadDocs();
        if (data.document_id) attachDoc(Number(data.document_id));
        showToast(`Added ${data.filename}`, "success");
      }
    } catch (err) {
      console.error("Upload error:", err);
      showToast("Couldn't reach the server. Check that the backend is running.", "error");
    } finally {
      setUploading(false);
      setUploadStatus("");
    }
  };

  const handleLoadSample = async () => {
    await handleUpload(new File([SAMPLE_DOC], "how-docusphere-works.md", { type: "text/markdown" }));
  };

  const handleDeleteDoc = async (id: number) => {
    try {
      const res = await fetch(`${API}/documents/${id}`, { method: "DELETE" });
      if (res.ok) {
        await loadDocs();
        setSelectedDocIds(prev => prev.filter(d => d !== id));
        showToast("Source deleted", "info");
      } else {
        const err = await res.json().catch(() => null);
        showToast(err?.detail || "Couldn't delete that source", "error");
      }
    } catch {
      showToast("Couldn't delete that source", "error");
    }
  };

  const handleDeleteAll = async (ids: number[]) => {
    try {
      const results = await Promise.all(ids.map(id => fetch(`${API}/documents/${id}`, { method: "DELETE" })));
      await loadDocs();
      setSelectedDocIds([]);
      const failed = results.filter(r => !r.ok).length;
      if (failed) showToast(`${failed} source${failed > 1 ? "s" : ""} couldn't be deleted`, "error");
      else showToast(`${ids.length} source${ids.length > 1 ? "s" : ""} deleted`, "success");
    } catch {
      showToast("Some sources couldn't be deleted", "error");
    }
  };

  const handleSendMessage = async (questionText: string) => {
    let currentSessionId = activeSessionId;
    if (!currentSessionId) {
      const newSession: ChatSession = {
        id: generateId(),
        title: "New chat",
        messages: [],
        createdAt: Date.now(),
        lastUpdatedAt: Date.now(),
        documentIds: selectedDocIds,
        browserSessionId: browserSessionId.current,
      };
      updateSessions(prev => [newSession, ...prev]);
      currentSessionId = newSession.id;
      setActiveSessionId(currentSessionId);
      localStorage.setItem(ACTIVE_SESSION_KEY, currentSessionId);
    }

    const userMsg: Message = { id: Date.now().toString(), role: "user", content: questionText };
    const assistantId = (Date.now() + 1).toString();
    const assistantMsg: Message = { id: assistantId, role: "assistant", content: "", citations: [], isStreaming: true };

    const currentMessages = sessions.find(s => s.id === currentSessionId)?.messages ?? [];

    const patchAssistant = (patch: Partial<Message>, touch = false) =>
      updateSessions(prev =>
        prev.map(s =>
          s.id === currentSessionId
            ? {
                ...s,
                messages: s.messages.map(m => (m.id === assistantId ? { ...m, ...patch } : m)),
                ...(touch ? { lastUpdatedAt: Date.now() } : {}),
              }
            : s
        )
      );

    updateSessions(prev =>
      prev.map(s =>
        s.id === currentSessionId
          ? {
              ...s,
              messages: [...s.messages, userMsg, assistantMsg],
              title: s.messages.length === 0 ? deriveChatTitle([userMsg]) : s.title,
              lastUpdatedAt: Date.now(),
              documentIds: selectedDocIds,
            }
          : s
      )
    );
    setIsStreaming(true);

    try {
      const payload = {
        question: questionText,
        document_ids: selectedDocIds.length > 0 ? selectedDocIds : null,
        history: currentMessages.slice(-6).map(m => ({ role: m.role, content: m.content })),
        enable_web_search: enableWebSearch,
      };

      const res = await fetch(`${API}/qa/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const queryRes = await fetch(`${API}/qa/query`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await queryRes.json().catch(() => ({}));
        patchAssistant({
          content: data.answer || data.detail || "No answer came back. Try rephrasing the question.",
          citations: data.citations || [],
          isStreaming: false,
        }, true);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No readable response body");

      const decoder = new TextDecoder();
      let accumulatedText = "";
      let currentCitations: CitationItem[] = [];
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const eventBlocks = buffer.split("\n\n");
        buffer = eventBlocks.pop() || "";

        for (const block of eventBlocks) {
          if (!block.trim()) continue;
          let eventType = "";
          let dataStr = "";
          for (const bl of block.split("\n")) {
            const trimmed = bl.trim();
            if (trimmed.startsWith("event: ")) eventType = trimmed.slice(7).trim();
            else if (trimmed.startsWith("data: ")) dataStr = trimmed.slice(6).trim();
          }

          if (eventType === "sources" && dataStr) {
            try {
              currentCitations = JSON.parse(dataStr);
              patchAssistant({ citations: currentCitations });
            } catch (e) { console.error("Sources parse error", e); }
          } else if (eventType === "token" && dataStr) {
            try {
              accumulatedText += JSON.parse(dataStr).token || "";
              patchAssistant({ content: accumulatedText });
            } catch (e) { console.error("Token parse error", e); }
          }
        }
      }

      patchAssistant({
        content: accumulatedText || "No answer came back. Try rephrasing the question.",
        citations: currentCitations,
        isStreaming: false,
      }, true);
    } catch (err) {
      console.error("Stream error:", err);
      patchAssistant({
        content: "I couldn't reach the server, so there's no answer. Check that the backend is running and try again.",
        isStreaming: false,
      });
    } finally {
      setIsStreaming(false);
    }
  };

  const quickAsk = (prompt: string) => {
    setMobileSidebarOpen(false);
    handleSendMessage(prompt);
  };

  return (
    <div className={`app ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
      <Sidebar
        docs={docs}
        docsLoaded={docsLoaded}
        selectedDocIds={selectedDocIds}
        onToggleDoc={handleToggleDoc}
        onSelectAll={handleSelectAll}
        onUpload={handleUpload}
        onDeleteDoc={handleDeleteDoc}
        onDeleteAll={handleDeleteAll}
        onOpenDriveModal={() => setIsDriveOpen(true)}
        onLoadSampleDoc={handleLoadSample}
        onInspectDoc={(doc) => setInspectingDoc(doc)}
        onQuickAsk={quickAsk}
        uploading={uploading}
        uploadStatus={uploadStatus}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onNewChat={handleNewChat}
        onSwitchSession={handleSwitchSession}
        onDeleteSession={handleDeleteSession}
        onCollapse={() => setSidebarCollapsed(true)}
        isMobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <ChatView
        messages={activeMessages}
        onSendMessage={handleSendMessage}
        onSelectCitation={setActiveCitation}
        onClearChat={handleClearChat}
        isStreaming={isStreaming}
        selectedDocCount={selectedDocIds.length}
        totalDocCount={docs.length}
        docsLoaded={docsLoaded}
        enableWebSearch={enableWebSearch}
        onToggleWebSearch={setEnableWebSearch}
        onOpenExamModal={() => setIsExamOpen(true)}
        sidebarCollapsed={sidebarCollapsed}
        onExpandSidebar={() => setSidebarCollapsed(false)}
        onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
        onUpload={handleUpload}
        onOpenDrive={() => setIsDriveOpen(true)}
        onLoadSample={handleLoadSample}
        uploading={uploading}
      />

      <CitationDrawer citation={activeCitation} onClose={closeCitation} />

      {inspectingDoc && (
        <ChunkModal documentId={inspectingDoc.id} filename={inspectingDoc.filename} onClose={() => setInspectingDoc(null)} />
      )}

      <DriveModal
        isOpen={isDriveOpen}
        onClose={() => setIsDriveOpen(false)}
        sessionId={browserSessionId.current}
        onSuccess={(data) => {
          loadDocs();
          if (data?.document_id) attachDoc(Number(data.document_id));
          showToast(`Added ${data?.filename ?? "file"}`, "success");
        }}
      />

      <ExamModal
        isOpen={isExamOpen}
        onClose={() => setIsExamOpen(false)}
        docs={docs}
        selectedDocIds={selectedDocIds}
        onSelectCitation={setActiveCitation}
      />

      <div className="toast-region" role="status" aria-live="polite">
        {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      </div>
    </div>
  );
}
