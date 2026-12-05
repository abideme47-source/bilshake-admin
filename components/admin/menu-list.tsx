"use client"

import { motion } from "framer-motion"
import { useState } from "react"
import "@/app/admin-menu.css"

export type MenuItem = {
  id: string
  nameEn: string
  nameAm?: string
  type: string
  categoryId: string
  price: number
  imageUrl?: string | null
  fasting: boolean
  available: boolean
}

export type MenuCategory = {
  id: string
  nameEn: string
  nameAm?: string
  type: string
}

type Props = {
  items: MenuItem[]
  categories: MenuCategory[]
  loading: boolean
  error: boolean
  lang: string
  onEdit: (item: MenuItem) => void
  onAdd: () => void
  onToggleAvailable: (item: MenuItem) => void
  onManageCategories: () => void
  onRetry: () => void
}

export default function MenuList({
  items,
  categories,
  loading,
  error,
  lang,
  onEdit,
  onAdd,
  onToggleAvailable,
  onManageCategories,
  onRetry,
}: Props) {
  const [type, setType] = useState<"food" | "drink">("food")
  const [fasting, setFasting] = useState<"all" | "fasting" | "non-fasting">("all")
  const [category, setCategory] = useState<string>("all")
  const [search, setSearch] = useState("")

  const foodCount = items.filter((i) => i.type === "food").length
  const drinkCount = items.filter((i) => i.type === "drink").length

  const filtered = items.filter((item) => {
    if (item.type !== type) return false
    if (category !== "all" && item.categoryId !== category) return false
    const name = lang === "am" && item.nameAm ? item.nameAm : item.nameEn
    if (!name.toLowerCase().includes(search.toLowerCase())) return false
    if (fasting === "fasting" && !item.fasting) return false
    if (fasting === "non-fasting" && item.fasting) return false
    return true
  })

  const typeCategories = categories
    .filter((c) => c.type === type)
    .filter((c) => items.some((m) => m.categoryId === c.id))

  return (
    <div className="mt-panel">
       <div className="mt-header">
         <div className="mt-header-actions">
          <div className="mt-search">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search"
            />
          </div>
           <button type="button" className="mt-add-btn" onClick={onAdd}>
             + Add <span className="add-full">item</span>
           </button>
        </div>
      </div>
      <div className="mt-controls">
        <div className="mt-seg">
          <button
            type="button"
            className={type === "food" ? "active" : ""}
            onClick={() => {
              setType("food")
              setCategory("all")
            }}
          >
            Food <span className="mt-count">{foodCount}</span>
          </button>
          <button
            type="button"
            className={type === "drink" ? "active" : ""}
            onClick={() => {
              setType("drink")
              setCategory("all")
            }}
          >
            Drink <span className="mt-count">{drinkCount}</span>
          </button>
        </div>
        <div className="mt-fasting">
          <button
            type="button"
            className={fasting === "all" ? "active" : ""}
            onClick={() => setFasting("all")}
          >
            All
          </button>
          <button
            type="button"
            className={fasting === "fasting" ? "active" : ""}
            onClick={() => setFasting("fasting")}
          >
            Fasting
          </button>
          <button
            type="button"
            className={fasting === "non-fasting" ? "active" : ""}
            onClick={() => setFasting("non-fasting")}
          >
            Non-fasting
          </button>
        </div>
        <div className="mt-search-mobile">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search"
          />
        </div>
      </div>
      <div className="mt-chips">
        <button
          type="button"
          className={category === "all" ? "active" : ""}
          onClick={() => setCategory("all")}
        >
          All
        </button>
        {typeCategories.map((c) => (
          <button
            type="button"
            key={c.id}
            className={category === c.id ? "active" : ""}
            onClick={() => setCategory(c.id)}
          >
            {lang === "am" && c.nameAm ? c.nameAm : c.nameEn}
          </button>
        ))}
        <button type="button" className="mt-cat-manage" onClick={onManageCategories}>
          Categories
        </button>
      </div>
      {loading && (
        <div className="mt-skeleton">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="mt-sk" />
          ))}
        </div>
      )}
      {error && !loading && (
        <div className="mt-empty">
          <strong>Failed to load</strong>
          <button type="button" className="mt-btn" onClick={onRetry}>
            Retry
          </button>
        </div>
      )}
      {!loading && !error && filtered.length === 0 && (
        <div className="mt-empty">
          <strong>No items found</strong>
          <button
            type="button"
            className="mt-btn"
            onClick={() => {
              setSearch("")
              setFasting("all")
              setCategory("all")
            }}
          >
            Clear filters
          </button>
        </div>
      )}
      {!loading && !error && filtered.length > 0 && (
        <motion.div
          key={type}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.15 }}
          className="mt-grid"
        >
          {filtered.map((item) => {
            const name =
              lang === "am" && item.nameAm ? item.nameAm : item.nameEn
            return (
              <button
                type="button"
                key={item.id}
                className={`mt-tile ${!item.available ? "sold-out" : ""}`}
                onClick={() => onEdit(item)}
                aria-label={`Edit ${name}`}
              >
                <div className="mt-tile-img">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt="" loading="lazy" />
                  ) : (
                    <div className="mt-tile-grad" />
                  )}
                  {!item.available && (
                    <span className="mt-sold-badge">Sold out</span>
                  )}
                </div>
                <div className="mt-tile-body">
                  <strong className="mt-tile-name">{name}</strong>
                  <span className="mt-tile-price">ETB {item.price}</span>
                  {item.fasting && <span className="mt-fasting-badge">Fasting</span>}
                  <div className="mt-tile-switch-row">
                    <span className="mt-tile-status">{item.available ? "Available" : "Sold out"}</span>
                    <label
                      className="mt-switch"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={item.available}
                        onChange={() => onToggleAvailable(item)}
                      />
                      <span className="mt-switch-track" />
                    </label>
                  </div>
                </div>
              </button>
            )
          })}
        </motion.div>
      )}
    </div>
  )
}
