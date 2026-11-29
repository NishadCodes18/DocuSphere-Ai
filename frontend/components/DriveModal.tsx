"use client";

import React, { useState } from "react";
import Modal from "./Modal";
import { API } from "../lib/api";

interface DriveModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (data: { document_id?: number; filename: string; chunks: number }) => void;
  sessionId?: string;
}

export default function DriveModal({ isOpen, onClose, onSuccess, sessionId }: DriveModalProps) {
  const [driveUrl, setDriveUrl] = useState("");
  const [customName, setCustomName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const close = () => {
    if (loading) return;
    setError("");
    onClose();
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!driveUrl.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API}/documents/upload-drive`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          drive_url: driveUrl.trim(),
          custom_filename: customName.trim() || undefined,
          session_id: sessionId,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.detail || `Import failed (${res.status}).`);
      onSuccess(data);
      setDriveUrl("");
      setCustomName("");
      onClose();
    } catch (err: any) {
      setError(err?.message || "Couldn't import that file.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title="Add from Google Drive" subtitle="Paste a share link. The file must be shared as “Anyone with the link”." onClose={close} size="sm">
      <form onSubmit={handleImport} className="form">
        <label className="field">
          <span>Share link or file ID</span>
          <input
            type="text"
            required
            autoFocus
            placeholder="https://drive.google.com/file/d/…"
            value={driveUrl}
            onChange={(e) => setDriveUrl(e.target.value)}
            disabled={loading}
          />
        </label>
        <label className="field">
          <span>Name <em>(optional)</em></span>
          <input
            type="text"
            placeholder="lecture-notes.pdf"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            disabled={loading}
          />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={close} disabled={loading}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={!driveUrl.trim() || loading}>
            {loading ? <><span className="spinner light" /> Importing…</> : "Import"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
