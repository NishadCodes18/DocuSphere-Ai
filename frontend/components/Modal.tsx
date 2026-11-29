"use client";

import React, { useEffect, useId, useRef } from "react";
import { IconX } from "./Icons";

interface ModalProps {
  title: string;
  subtitle?: React.ReactNode;
  onClose: () => void;
  size?: "sm" | "md" | "lg";
  children: React.ReactNode;
}

export default function Modal({ title, subtitle, onClose, size = "md", children }: ModalProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // the citation drawer handles Escape itself when it sits on top
      if (e.key === "Escape" && !document.querySelector(".drawer")) closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, []);

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        ref={panelRef}
        className={`modal modal-${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="modal-head">
          <div>
            <h2 id={titleId} className="modal-title">{title}</h2>
            {subtitle && <p className="modal-sub">{subtitle}</p>}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <IconX />
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}
