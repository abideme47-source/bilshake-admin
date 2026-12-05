"use client"

import { useState } from "react"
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

export default function BannerList({ banners, lang, t, onAdd, onEdit, onDelete, onToggle, onMoveUp, onMoveDown }: Props) {
  const max = 5
  const today = new Date()
  const endOfDay = (d: string) => { const x = new Date(d); x.setHours(23,59,59,999); return x }
  const isEnded = (b: Banner) => !!b.until && endOfDay(b.until) < today
  const liveCount = banners.filter((b) => !isEnded(b) && b.active).length
  const hiddenCount = banners.filter((b) => !isEnded(b) && !b.active).length
  const endedCount = banners.filter((b) => isEnded(b)).length
  const freeSlots = max - banners.length

  return (
    <div className="admin-banner-section">
      <p className="banner-summary">{liveCount} live · {hiddenCount} hidden{endedCount > 0 ? ` · ${endedCount} ended` : ""} · {freeSlots} slots free</p>
      <div className="banner-grid">
        {banners.map((b, i) => {
          const ended = isEnded(b)
          let status = "Hidden"
          let statusColor = "#6B655E"
          let statusText = t("hidden")
          if (ended) { status = "Ended"; statusColor = "#A3321A"; statusText = `${t("ended")} ${b.until}` }
          else if (b.active) { status = "Live"; statusColor = "#2F6B3A"; statusText = b.until ? `Live · till ${b.until}` : "Live" }
          return (
            <div className="banner-card" key={b.id}>
              <div className="banner-card-top" style={{ background: b.color, minHeight: 92, padding: 16, position: "relative", paddingRight: 106 }}>
                <h3 className="banner-card-title">{lang === "am" ? b.am : b.title}</h3>
                <p className="banner-card-sub">{t("lightMeal")}</p>
                <div className="banner-arrows">
                  <button type="button" className="banner-arrow" onClick={() => onMoveUp(i)} disabled={i === 0} aria-disabled={i === 0} aria-label={t("moveUp")}>↑</button>
                  <button type="button" className="banner-arrow" onClick={() => onMoveDown(i)} disabled={i === banners.length - 1} aria-disabled={i === banners.length - 1} aria-label={t("moveDown")}>↓</button>
                </div>
              </div>
              <div className="banner-card-bottom">
                <span className="banner-status" style={{ color: statusColor, fontWeight: 700, fontSize: 13 }}>{statusText}</span>
                <button type="button" role="switch" aria-checked={b.active} className={`banner-switch ${b.active ? "on" : "off"}`} onClick={() => onToggle(b)} />
                <button type="button" className="banner-btn" onClick={() => onEdit(b)}>{t("edit")}</button>
                <button type="button" className="banner-btn banner-delete" aria-label={t("deleteBanner")} onClick={() => onDelete(b.id)}>×</button>
              </div>
            </div>
          )
        })}
        <button type="button" className="banner-add-card" onClick={onAdd} disabled={banners.length >= max}>
          {banners.length >= max ? `All ${max} slots are used. Delete one to add a new banner.` : `+ Add banner · ${freeSlots} slots left`}
        </button>
      </div>
    </div>
  )
}