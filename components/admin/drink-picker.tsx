"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Search, X } from "lucide-react";

export type PickerDrink = {
  id: string;
  nameEn: string;
  nameAm: string;
  price: number;
  imageUrl: string;
  available: boolean;
};

type Labels = {
  title: string;
  search: string;
  cancel: string;
  add: string;
  soldOut: string;
  empty: string;
  close: string;
};

type Props = {
  drinks: PickerDrink[];
  selectedIds: string[];
  lang: "en" | "am";
  labels: Labels;
  onConfirm: (ids: string[]) => void;
  onClose: () => void;
};

export default function DrinkPicker({
  drinks,
  selectedIds,
  lang,
  labels,
  onConfirm,
  onClose,
}: Props) {
  const [checked, setChecked] = useState<string[]>(() =>
    selectedIds.filter((id) => drinks.some((d) => d.id === id)),
  );
  const [query, setQuery] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const nameOf = (d: PickerDrink) =>
    lang === "am" && d.nameAm ? d.nameAm : d.nameEn;

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return drinks;
    return drinks.filter(
      (d) =>
        d.nameEn.toLowerCase().includes(q) ||
        d.nameAm.toLowerCase().includes(q),
    );
  }, [drinks, query]);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      opener?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const nodes = dialogRef.current.querySelectorAll<HTMLElement>(
        "button:not([disabled]), input:not([disabled])",
      );
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === dialogRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  const toggle = (id: string) =>
    setChecked((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );

  return createPortal(
    <div
      className="dp-overlay"
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="dp-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={labels.title}
        ref={dialogRef}
        tabIndex={-1}
      >
        <div className="dp-head">
          <h2>{labels.title}</h2>
          <button
            type="button"
            className="dp-x"
            aria-label={labels.close}
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        <div className="dp-search">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={labels.search}
            aria-label={labels.search}
          />
        </div>
        <div className="dp-list">
          {list.length === 0 ? (
            <p className="dp-empty">{labels.empty}</p>
          ) : (
            list.map((d) => (
              <label key={d.id} className="dp-row">
                <input
                  type="checkbox"
                  checked={checked.includes(d.id)}
                  onChange={() => toggle(d.id)}
                />
                {d.imageUrl ? (
                  <img className="dp-thumb" src={d.imageUrl} alt="" />
                ) : (
                  <span className="dp-thumb" />
                )}
                <span className="dp-info">
                  <span className="dp-name">{nameOf(d)}</span>
                  <span className="dp-price">ETB {d.price}</span>
                </span>
                {!d.available && (
                  <span className="dp-tag">{labels.soldOut}</span>
                )}
              </label>
            ))
          )}
        </div>
        <div className="dp-foot">
          <button type="button" className="dp-btn" onClick={onClose}>
            {labels.cancel}
          </button>
          <button
            type="button"
            className="dp-btn dp-primary"
            onClick={() => onConfirm(checked)}
          >
            {labels.add} ({checked.length})
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
