"use client"

import { useState } from "react"
import { ArrowUp, ArrowDown } from "lucide-react"
import "@/app/admin-banner.css"

type Banner = { id: number; title: string; am: string; from?: string; until?: string; active: boolean; color: string }

type Props = {
  banners: Banner[]
  lang: string
  t: (key: string) => string
  onAdd: () => void
  onEdit: (b: Banner) => void
  onDelete: (id: number) => void
  onToggle: (b: Banner) => void
  onMoveUp: (i: number) => void
  onMoveDown: (i: number) => void
}

function parseUntil(s?: string): Date | null {
  if (!s) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return new Date(s + "T23:59:59")
  const m = s.match(/^(\d{1,2})\s+([A-Za-z]{3,})$/)
  if (m) {
    const months: Record<string, number> = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 }
    const mon = months[m[2].slice(0, 3)]
    if (mon !== undefined) {
      const d = new Date()
      d.setFullYear(d.getFullYear(), mon, parseInt(m[1], 10))
      d.setHours(23, 59, 59, 999)
      return d
    }
  }
  return null
}

function getBannerStatus(b: Banner, today: Date) {
  const end = parseUntil(b.until)
  if (end && end < today) return "ended"
  if (b.active) return "live"
  return "hidden"
}

function fmtDate(s: string) {
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return s
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
  return `${parseInt(m[3], 10)} ${months[parseInt(m[2], 10) - 1]}`
}

export default function BannerList({ banners, lang, t, onAdd, onEdit, onDelete, onToggle, onMoveUp, onMoveDown }: Props) {
  const today = new Date()
  const max = 5
  const liveCount = banners.filter((b) => getBannerStatus(b, today) === "live").length
  const hiddenCount = banners.filter((b) => getBannerStatus(b, today) === "hidden").length
  const endedCount = banners.filter((b) => getBannerStatus(b, today) === "ended").length
  const freeSlots = max - banners.length

  return (
    <div className="bn-root">
      <div className="bn-header">
        <p className="bn-summary">{liveCount} live · {hiddenCount} hidden{endedCount > 0 ? ` · ${endedCount} ended` : ""} · {freeSlots} slots free</p>
        <p className="bn-note">{t("bannerRotationNotice")}</p>
      </div>
      {banners.map((b, i) => {
        const st = getBannerStatus(b, today)
        let statusColor = "#6B655E"
        let statusText = t("hidden")
        if (st === "ended") { statusColor = "#A3321A"; statusText = `${t("ended")} ${fmtDate(b.until!)}` }
        else if (st === "live") { statusColor = "#2F6B3A"; statusText = b.until ? `Live · till ${fmtDate(b.until)}` : "Live" }
        return (
          <div className="bn-card" key={b.id}>
            <div className="bn-art" style={{ background: b.color }}>
              <h3 className="bn-title">{lang === "am" && b.am ? b.am : b.title}</h3>
              <div className="bn-arrows">
                <button type="button" className="bn-arrow" onClick={() => onMoveUp(i)} disabled={i === 0} aria-disabled={i === 0} aria-label={t("moveUp")}><ArrowUp size={20} /></button>
                <button type="button" className="bn-arrow" onClick={() => onMoveDown(i)} disabled={i === banners.length - 1} aria-disabled={i === banners.length - 1} aria-label={t("moveDown")}><ArrowDown size={20} /></button>
              </div>
            </div>
            <div className="bn-row">
              <span className="bn-status" style={{ color: statusColor }}>{statusText}</span>
              <button type="button" role="switch" aria-checked={b.active} className={`bn-switch ${b.active ? "on" : "off"}`} onClick={() => onToggle(b)} />
              <button type="button" className="bn-btn" onClick={() => onEdit(b)}>{t("edit")}</button>
              <button type="button" className="bn-btn bn-delete" aria-label={t("deleteBanner")} onClick={() => onDelete(b.id)}>×</button>
            </div>
          </div>
        )
      })}
      <button type="button" className="bn-add" onClick={onAdd} disabled={banners.length >= max}>
        {banners.length >= max ? t("allSlotsUsed") : `${t("addBanner")} · ${freeSlots} ${t("slotsFree")}`}
      </button>
    </div>
  )
}