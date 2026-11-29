"use client";

import React, { useEffect, useRef, useState } from "react";
import Modal from "./Modal";
import MarkdownRenderer from "./MarkdownRenderer";
import type { DocumentItem } from "./Sidebar";
import type { CitationItem } from "./CitationDrawer";
import { IconCheck, IconCopy, IconDownload, IconGlobe } from "./Icons";
import { API } from "../lib/api";

interface ExamModalProps {
  isOpen: boolean;
  onClose: () => void;
  docs: DocumentItem[];
  selectedDocIds: number[];
  onSelectCitation?: (citation: CitationItem) => void;
}

const FORMATS = [
  { id: "short", label: "Short answer", note: "2–3 marks. Definition, keywords, two-line answer." },
  { id: "medium", label: "Medium answer", note: "5 marks. Numbered steps and derivations." },
  { id: "long", label: "Long answer", note: "10 marks. Full theory and structure." },
  { id: "oral", label: "Viva", note: "Examiner questions, follow-ups and common mistakes." },
  { id: "mcq", label: "Multiple choice", note: "Four options with an answer key and reasoning." },
];

const COUNTS = [
  { value: 3, label: "3" },
  { value: 5, label: "5" },
  { value: 10, label: "10" },
  { value: 0, label: "Full coverage" },
];

export default function ExamModal({ isOpen, onClose, docs, selectedDocIds, onSelectCitation }: ExamModalProps) {
  const [examType, setExamType] = useState("short");
  const [count, setCount] = useState(5);
  const [topic, setTopic] = useState("");
  const [target, setTarget] = useState<number | "all">("all");
  const [enableWeb, setEnableWeb] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [citations, setCitations] = useState<CitationItem[]>([]);
  const [copied, setCopied] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [result]);

  if (!isOpen) return null;

  const generate = async () => {
    setLoading(true);
    setResult(null);
    setError("");
    const docIds = target === "all" ? (selectedDocIds.length ? selectedDocIds : null) : [target];
    try {
      const res = await fetch(`${API}/qa/frame-exam`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          document_ids: docIds,
          exam_type: examType,
          count,
          topic_focus: topic.trim() || undefined,
          enable_web_search: enableWeb,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.detail || `Request failed (${res.status}).`);
      setResult(data.content);
      setCitations(data.citations || []);
    } catch (err: any) {
      setError(err?.message || "Couldn't generate questions.");
    } finally {
      setLoading(false);
    }
  };

  const copy = () => {
    if (!result) return;
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const download = () => {
    if (!result) return;
    const url = URL.createObjectURL(new Blob([result], { type: "text/markdown" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `practice-${examType}-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Modal title="Practice questions" subtitle="Questions and model answers taken from your sources." onClose={onClose} size="lg">
      <div className="modal-scroll">
        <div className="form">
          <fieldset className="field">
            <legend>Format</legend>
            <div className="option-list">
              {FORMATS.map((f) => (
                <label key={f.id} className={`option ${examType === f.id ? "is-on" : ""}`}>
                  <input type="radio" name="exam-format" value={f.id} checked={examType === f.id} onChange={() => setExamType(f.id)} />
                  <span className="option-label">{f.label}</span>
                  <span className="option-note">{f.note}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="form-row">
            <fieldset className="field">
              <legend>How many</legend>
              <div className="segmented" role="radiogroup">
                {COUNTS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    role="radio"
                    aria-checked={count === c.value}
                    className={count === c.value ? "is-on" : ""}
                    onClick={() => setCount(c.value)}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <label className="field">
              <span>From</span>
              <select value={target} onChange={(e) => setTarget(e.target.value === "all" ? "all" : Number(e.target.value))}>
                <option value="all">
                  {selectedDocIds.length ? `Selected sources (${selectedDocIds.length})` : "All sources"}
                </option>
                {docs.map((d) => <option key={d.id} value={d.id}>{d.filename}</option>)}
              </select>
            </label>
          </div>

          <label className="field">
            <span>Focus on a topic <em>(optional)</em></span>
            <input type="text" placeholder="e.g. k-means, elbow method" value={topic} onChange={(e) => setTopic(e.target.value)} />
          </label>

          <label className="check">
            <input type="checkbox" checked={enableWeb} onChange={(e) => setEnableWeb(e.target.checked)} />
            <IconGlobe size={14} /> Also check definitions on the web
          </label>

          {error && <p className="form-error" role="alert">{error}</p>}

          <div className="form-actions">
            <button className="btn btn-primary" onClick={generate} disabled={loading || docs.length === 0}>
              {loading ? <><span className="spinner light" /> Writing questions…</> : result ? "Generate again" : "Generate"}
            </button>
          </div>
        </div>

        {result && (
          <div className="exam-result" ref={resultRef}>
            <div className="exam-result-bar">
              <span className="muted">{count === 0 ? "Full coverage" : `${count} questions`}</span>
              <div className="exam-result-actions">
                <button className="btn btn-tiny" onClick={copy}>
                  {copied ? <><IconCheck size={13} /> Copied</> : <><IconCopy size={13} /> Copy</>}
                </button>
                <button className="btn btn-tiny" onClick={download}><IconDownload size={13} /> Download .md</button>
              </div>
            </div>
            <MarkdownRenderer content={result} citations={citations} onSelectCitation={onSelectCitation} />
          </div>
        )}
      </div>
    </Modal>
  );
}
