"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  CirclePlus,
  Clock3,
  FileImage,
  MapPin,
  Minus,
  Pencil,
  Plus,
  ReceiptText,
  Search,
  ShoppingBag,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { initialBanners, type Banner, type MenuOption } from "@/lib/admin-mock";
import { SalesDashboard } from "@/components/admin/sales-dashboard";
import MenuList from "@/components/admin/menu-list";
import { type Language, type TranslationKey } from "@/data/admin-translations";
import { useAdminLocale } from "@/components/admin/admin-locale";

type OrderItem = {
  name: string;
  am?: string;
  qty: number;
  price: number;
  size?: string | null;
  addons?: string[];
  note?: string;
};
type Order = {
  id: string;
  number: number;
  time: string;
  type: "cafe" | "delivery";
  phone?: string;
  location?: string;
  notes?: string;
  table?: string;
  customer?: string;
  items: OrderItem[];
  total: number;
  paid: boolean;
  status: "pending" | "cooking" | "ready";
};
type OrderStatus = "pending" | "cooking" | "ready";

const money = (value: number) => `ETB ${value.toLocaleString()}`;
const categoryKeys: Record<string, TranslationKey> = {
  Burgers: "catBurgers",
  Pizza: "catPizza",
  Juices: "catJuices",
  Shawarma: "catShawarma",
  Fasting: "catFasting",
};
const tabs = [
  { href: "/admin", key: "orders" as const, icon: ReceiptText },
  { href: "/admin/sales", key: "sales" as const, icon: ShoppingBag },
  { href: "/admin/menu", key: "menu" as const, icon: UtensilsCrossed },
  { href: "/admin/banner", key: "banner" as const, icon: FileImage },
];
const statuses: { value: OrderStatus; am: string; en: string }[] = [
  { value: "pending", am: "በመጠባበቅ ላይ", en: "Pending" },
  { value: "cooking", am: "እየተዘጋጀ ነው", en: "Preparing" },
  { value: "ready", am: "ተዘጋጅቷል", en: "Ready" },
];

function mapRow(row: any): Order {
  return {
    id: row.id,
    number: row.daily_number,
    time: new Date(row.created_at).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
    type: row.channel === "delivery" ? "delivery" : "cafe",
    phone: row.delivery_phone ?? undefined,
    location: row.delivery_location ?? undefined,
    notes: row.notes ?? undefined,
    table: row.table_number ?? undefined,
    items: (row.items || []).map((i: any) => ({
      name: i.name,
      am: i.name_am,
      qty: i.quantity,
      price: i.unit_price,
      size: i.size,
      addons: i.add_ons,
      note: i.note,
    })),
    total: row.total,
    paid: row.paid,
    status: row.status,
  };
}

type AdminCategory = {
  id: string;
  nameEn: string;
  nameAm: string;
  type: "food" | "drink";
};
type AdminMenuItem = {
  id: string;
  nameEn: string;
  nameAm: string;
  type: "food" | "drink";
  categoryId: string;
  price: number;
  imageUrl: string;
  descriptionEn: string;
  ingredients: string[];
  fasting: boolean;
  available: boolean;
  sortOrder: number;
  suggestedDrinkIds: string[];
  sizes: MenuOption[];
  addOns: MenuOption[];
};

export function AdminWorkspace() {
  const pathname = usePathname();
  const { language: lang, setLanguage: setLang, t } = useAdminLocale();
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [menu, setMenu] = useState<AdminMenuItem[]>([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState(false);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [sizes, setSizes] = useState<MenuOption[]>([]);
  const [addons, setAddons] = useState<MenuOption[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [menuType, setMenuType] = useState<"fasting" | "non-fasting">(
    "non-fasting",
  );
  const [menuFilter, setMenuFilter] = useState<
    "all" | "fasting" | "non-fasting"
  >("all");
  const [menuSection, setMenuSection] = useState<"food" | "drink">("food");
  const [categoryDialog, setCategoryDialog] = useState(false);
  const [categoryError, setCategoryError] = useState(false);
  const [banners, setBanners] = useState<Banner[]>(initialBanners);
  const [orderType, setOrderType] = useState<"cafe" | "delivery">("cafe");
  const [expanded, setExpanded] = useState<string[]>([]);
  const [modal, setModal] = useState<"delivery" | "menu" | "banner" | null>(
    null,
  );
  const [editingMenu, setEditingMenu] = useState<AdminMenuItem | null>(null);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    kind: "menu" | "banner";
    id: string;
  } | null>(null);
  const [formError, setFormError] = useState("");
  const [search, setSearch] = useState("");
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [manualTotal, setManualTotal] = useState<number | null>(null);
  const [toast, setToast] = useState("");
  const [uploading, setUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState("");
  const subtotal = menu.reduce(
    (sum, item) => sum + item.price * (counts[item.id] || 0),
    0,
  );
  const route = pathname.endsWith("/sales")
    ? "sales"
    : pathname.endsWith("/menu")
      ? "menu"
      : pathname.endsWith("/banner")
        ? "banner"
        : "orders";

  const fetchOrders = async () => {
    try {
      const res = await fetch("/api/admin/orders", { cache: "no-store" });
      if (!res.ok) throw new Error("fail");
      const data = await res.json();
      setOrders(data.map(mapRow));
      setOrdersError(false);
      setLastUpdated(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      );
    } catch {
      setOrdersError(true);
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    if (route !== "orders") return;
    fetchOrders();
    let interval: any = null;
    const start = () => {
      if (interval) return;
      interval = setInterval(() => {
        if (document.visibilityState === "visible") fetchOrders();
      }, 5000);
    };
    const stop = () => {
      if (interval) {
        clearInterval(interval);
        interval = null;
      }
    };
    const onVis = () => {
      if (document.visibilityState === "visible") fetchOrders();
    };
    start();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [route]);

  const fetchMenu = async () => {
    setMenuLoading(true);
    try {
      const res = await fetch("/api/admin/menu", { cache: "no-store" });
      if (!res.ok) throw new Error("fail");
      const data = await res.json();
      setMenu(data.items);
      setCategories(data.categories);
      setMenuError(false);
    } catch {
      setMenuError(true);
    } finally {
      setMenuLoading(false);
    }
  };

  useEffect(() => {
    if (route !== "menu") return;
    fetchMenu();
  }, [route]);

  const activeOrders = orders
    .filter((o) => o.type === orderType && o.status !== "ready")
    .sort((a, b) => a.number - b.number);
  const readyOrders = orders
    .filter((o) => o.type === orderType && o.status === "ready")
    .sort((a, b) => a.number - b.number);

  const toggle = (
    list: string[],
    id: string,
    setter: (value: string[]) => void,
  ) => setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const patchOrder = (id: string, change: Partial<Order>) =>
    setOrders((prev) =>
      prev.map((o) => (o.id === id ? { ...o, ...change } : o)),
    );

  const onPay = async (order: Order) => {
    const newPaid = !order.paid;
    patchOrder(order.id, { paid: newPaid });
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/paid`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paid: newPaid }),
      });
      if (!res.ok) throw new Error("fail");
    } catch {
      patchOrder(order.id, { paid: order.paid });
      setToast("Update failed");
      setTimeout(() => setToast(""), 2500);
    }
  };
  const onStatus = async (order: Order, status: OrderStatus) => {
    const prev = order.status;
    patchOrder(order.id, { status });
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("fail");
    } catch {
      patchOrder(order.id, { status: prev });
      setToast("Update failed");
      setTimeout(() => setToast(""), 2500);
    }
  };

  const title = t(route as TranslationKey);
  const submitDelivery = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const phone = String(form.get("phone") || "").trim(),
      location = String(form.get("location") || "").trim();
    const items = menu
      .filter((item) => (counts[item.id] || 0) > 0)
      .map((item) => ({
        name: item.nameEn,
        am: item.nameAm,
        qty: counts[item.id],
        price: item.price,
      }));
    if (!phone || !location || !items.length) {
      setFormError(!phone || !location ? t("required") : t("minItem"));
      return;
    }
    const totalField = form.get("total");
    const total =
      totalField === null
        ? items.reduce((sum, item) => sum + (item.price || 0) * item.qty, 0)
        : Math.max(0, Number(totalField) || 0);
    setOrders((prev) => {
      const id = String(
        Math.max(0, ...prev.map((order) => Number(order.id) || 0)) + 1,
      ).padStart(3, "0");
      return [
        {
          id,
          time: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          type: "delivery",
          phone,
          location,
          notes: String(form.get("notes") || ""),
          items,
          total,
          paid: false,
          status: "pending",
        },
        ...prev,
      ];
    });
    setCounts({});
    setFormError("");
    setModal(null);
  };
  const closeModal = () => {
    setModal(null);
    setFormError("");
    setEditingMenu(null);
    setEditingBanner(null);
    setImagePreview("");
    setUploading(false);
  };
  const saveMenu = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const nameEn = String(form.get("name") || "").trim();
    const price = Number(form.get("price"));
    const categoryId = String(form.get("category") || "");
    const itemType: "food" | "drink" =
      categories.find((c) => c.id === categoryId)?.type ??
      (menuType === "fasting" ? "food" : "food");
    const body = {
      id: editingMenu?.id,
      nameEn,
      nameAm: String(form.get("am") || ""),
      type: itemType,
      categoryId,
      price: Number.isInteger(price) && price >= 0 ? price : 0,
      imageUrl: imagePreview || editingMenu?.imageUrl || "",
      descriptionEn: String(form.get("description") || ""),
      ingredients: String(form.get("ingredients") || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      fasting: form.get("fasting") === "on",
      available: form.get("available") === "on",
      sortOrder: Number(form.get("sortOrder")) || 0,
      suggestedDrinkIds: String(form.get("suggestedDrinks") || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      sizes,
      addOns: addons,
    };
    setFormError("");
    try {
      const res = await fetch("/api/admin/menu/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        setFormError(e.error || "Save failed");
        return;
      }
      setToast("Saved");
      setTimeout(() => setToast(""), 2000);
      closeModal();
      fetchMenu();
    } catch {
      setFormError("Save failed");
    }
  };
  const toggleAvailable = async (item: AdminMenuItem) => {
    const next = !item.available;
    setMenu((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, available: next } : i)),
    );
    try {
      const res = await fetch("/api/admin/menu/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...item, available: next }),
      });
      if (!res.ok) throw new Error("fail");
    } catch {
      setMenu((prev) =>
        prev.map((i) =>
          i.id === item.id ? { ...i, available: item.available } : i,
        ),
      );
      setToast("Update failed");
      setTimeout(() => setToast(""), 2500);
    }
  };
  const uploadImage = async (file: File) => {
    setUploading(true);
    setFormError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/menu/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data.error || "Upload failed");
        return;
      }
      setImagePreview(data.url);
    } catch {
      setFormError("Upload failed");
    } finally {
      setUploading(false);
    }
  };
  const saveBanner = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const entry: Banner = {
      id: editingBanner?.id || Date.now(),
      title: String(form.get("title") || "A little joy in every bite"),
      am: String(form.get("am") || ""),
      from: String(form.get("from") || "") || undefined,
      until: String(form.get("until") || "") || undefined,
      active: form.get("active") === "on",
      color: editingBanner?.color || "#f5e3d3",
    };
    setBanners((prev) =>
      editingBanner
        ? prev.map((b) => (b.id === editingBanner.id ? entry : b))
        : [...prev, entry],
    );
    closeModal();
  };

  return (
    <div className="admin-shell" lang={lang}>
      <header className="topbar">
        <div
          className={`language language-${lang}`}
          role="group"
          aria-label={t("language")}
        >
          <span className="segment-pill" aria-hidden="true" />
          <button
            type="button"
            className={lang === "en" ? "selected" : ""}
            aria-pressed={lang === "en"}
            onClick={() => setLang("en")}
          >
            {lang === "en" && <Check size={12} />}EN
          </button>
          <button
            type="button"
            className={lang === "am" ? "selected" : ""}
            aria-pressed={lang === "am"}
            onClick={() => setLang("am")}
          >
            {lang === "am" && <Check size={12} />}አማ
          </button>
        </div>
      </header>
      <main className="admin-main">
        <div className="page-heading">
          <div className="page-title-row">
            <h1>{title}</h1>
            {route === "orders" && (
              <div className="updated">
                {t("updated")} {lastUpdated}
              </div>
            )}
          </div>
        </div>
        {route === "orders" && (
          <section className="route-transition">
            <div className="orders-toolbar">
              <div
                className={`segmented two-segments ${orderType === "delivery" ? "segment-second" : "segment-first"}`}
                role="group"
                aria-label={t("orderType")}
              >
                <span className="segment-pill" aria-hidden="true" />
                <button
                  type="button"
                  className={orderType === "cafe" ? "active" : ""}
                  aria-pressed={orderType === "cafe"}
                  onClick={() => setOrderType("cafe")}
                >
                  {orderType === "cafe" && <Check size={12} />}
                  {t("inCafe")}{" "}
                  <span>
                    {
                      orders.filter(
                        (o) => o.type === "cafe" && o.status !== "ready",
                      ).length
                    }
                  </span>
                </button>
                <button
                  type="button"
                  className={orderType === "delivery" ? "active" : ""}
                  aria-pressed={orderType === "delivery"}
                  onClick={() => setOrderType("delivery")}
                >
                  {orderType === "delivery" && <Check size={12} />}
                  {t("delivery")}{" "}
                  <span>
                    {
                      orders.filter(
                        (o) => o.type === "delivery" && o.status !== "ready",
                      ).length
                    }
                  </span>
                </button>
              </div>
            </div>
            {ordersLoading && (
              <div className="order-list">
                <div className="empty-state">
                  <strong>Loading…</strong>
                </div>
              </div>
            )}
            {ordersError && !ordersLoading && (
              <div className="empty-state">
                <strong>Failed to load</strong>
                <button className="button subtle" onClick={fetchOrders}>
                  Try again
                </button>
              </div>
            )}
            {!ordersLoading &&
              !ordersError &&
              activeOrders.length === 0 &&
              readyOrders.length === 0 && (
                <EmptyState text={t("noOrders")} hint={t("emptyOrdersHint")} />
              )}
            {!ordersLoading &&
              !ordersError &&
              (activeOrders.length > 0 || readyOrders.length > 0) && (
                <div className="order-list">
                  {activeOrders.map((order) => (
                    <OrderCard
                      key={order.id}
                      order={order}
                      lang={lang}
                      t={t}
                      expanded={expanded.includes(order.id)}
                      onExpand={() => toggle(expanded, order.id, setExpanded)}
                      onPay={() => onPay(order)}
                      onStatus={(status) => onStatus(order, status)}
                    />
                  ))}
                </div>
              )}
            {!ordersLoading && !ordersError && readyOrders.length > 0 && (
              <>
                <div className="section-label">
                  <span>{t("readySection").toUpperCase()}</span>
                  <span className="label-line" />
                </div>
                <div className="order-list quiet-list">
                  {readyOrders.map((order) => (
                    <OrderCard
                      key={order.id}
                      order={order}
                      lang={lang}
                      t={t}
                      expanded={expanded.includes(order.id)}
                      onExpand={() => toggle(expanded, order.id, setExpanded)}
                      onPay={() => onPay(order)}
                      onStatus={(status) => onStatus(order, status)}
                    />
                  ))}
                </div>
              </>
            )}
            {toast && <div className="login-notice">{toast}</div>}
          </section>
        )}
        {route === "sales" && <SalesDashboard lang={lang} t={t} />}
        {route === "menu" && (
          <section className="route-transition admin-menu-section">
            {menuLoading ? (
              <div className="menu-skeleton-list">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div className="menu-skeleton-card" key={i}>
                    <div className="sk sk-img" />
                    <div className="sk sk-line" />
                    <div className="sk sk-line short" />
                  </div>
                ))}
              </div>
            ) : menuError ? (
              <div className="empty-state">
                <strong>Failed to load</strong>
                <button className="button subtle" onClick={fetchMenu}>
                  Try again
                </button>
              </div>
            ) : (
              <>
                <div className="menu-header">
                  <p className="menu-sub">
                    {menu.filter((i) => i.type === "food").length}{" "}
                    {lang === "am" ? "ምግቦች" : "food"} ·{" "}
                    {menu.filter((i) => i.type === "drink").length}{" "}
                    {lang === "am" ? "መጠቦች" : "drinks"}
                  </p>
                  <button
                    className="button primary menu-add-btn"
                    onClick={() => {
                      setEditingMenu(null);
                      const firstCat = categories.find(
                        (c) => c.type === menuSection,
                      );
                      setSelectedCategory(firstCat?.id || "");
                      setMenuType("non-fasting");
                      setSizes([]);
                      setAddons([]);
                      setImagePreview("");
                      setModal("menu");
                    }}
                  >
                    <Plus size={17} />
                    {t("addItem")}
                  </button>
                </div>
                <div className="menu-controls">
                  <div
                    className={`menu-section-segmented segmented two-segments ${menuSection === "drink" ? "segment-second" : "segment-first"}`}
                    role="group"
                    aria-label={t("menuFilter")}
                  >
                    <span className="segment-pill" aria-hidden="true" />
                    <button
                      type="button"
                      className={menuSection === "food" ? "active" : ""}
                      aria-pressed={menuSection === "food"}
                      onClick={() => setMenuSection("food")}
                    >
                      {lang === "am" ? "ምግብ" : "Food"}{" "}
                      <span className="seg-count">
                        {menu.filter((i) => i.type === "food").length}
                      </span>
                    </button>
                    <button
                      type="button"
                      className={menuSection === "drink" ? "active" : ""}
                      aria-pressed={menuSection === "drink"}
                      onClick={() => setMenuSection("drink")}
                    >
                      {lang === "am" ? "መጠጥ" : "Drink"}{" "}
                      <span className="seg-count">
                        {menu.filter((i) => i.type === "drink").length}
                      </span>
                    </button>
                  </div>
                  <div className="search-field menu-search">
                    <Search size={16} />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={t("search")}
                    />
                  </div>
                </div>
                <div className="menu-chip-row fasting-chips">
                  <div
                    className="fasting-seg segmented three-segments"
                    role="group"
                    aria-label={t("menuFilter")}
                  >
                    {(["all", "fasting", "non-fasting"] as const).map(
                      (filter) => (
                        <button
                          key={filter}
                          type="button"
                          className={menuFilter === filter ? "active" : ""}
                          aria-pressed={menuFilter === filter}
                          onClick={() => setMenuFilter(filter)}
                        >
                          {t(
                            filter === "all"
                              ? "all"
                              : filter === "fasting"
                                ? "fasting"
                                : "nonFasting",
                          )}
                        </button>
                      ),
                    )}
                  </div>
                </div>
                <div className="menu-chip-row cat-chips">
                  <button
                    type="button"
                    className={`menu-chip${filterCategory === "all" ? " active" : ""}`}
                    onClick={() => setFilterCategory("all")}
                  >
                    {t("all")}
                  </button>
                  {categories
                    .filter((c) => c.type === menuSection)
                    .map((c) => (
                      <button
                        type="button"
                        className={`menu-chip${filterCategory === c.id ? " active" : ""}`}
                        key={c.id}
                        onClick={() => setFilterCategory(c.id)}
                      >
                        {lang === "am" && c.nameAm ? c.nameAm : c.nameEn}
                      </button>
                    ))}
                </div>
                <div className="menu-list">
                  {menu.filter(
                    (item) =>
                      item.type === menuSection &&
                      (filterCategory === "all" ||
                        item.categoryId === filterCategory) &&
                      (lang === "am" && item.nameAm ? item.nameAm : item.nameEn)
                        .toLowerCase()
                        .includes(search.toLowerCase()) &&
                      (menuFilter === "all" ||
                        (menuFilter === "fasting"
                          ? item.fasting
                          : !item.fasting)),
                  ).length === 0 ? (
                    <div className="empty-state menu-empty">
                      <strong>
                        {lang === "am" ? "ምንም አልተገኘም" : "No items found"}
                      </strong>
                      <button
                        className="button subtle"
                        onClick={() => {
                          setSearch("");
                          setMenuFilter("all");
                          setFilterCategory("all");
                        }}
                      >
                        {lang === "am" ? "አጣራ አጽዳ" : "Clear filters"}
                      </button>
                    </div>
                  ) : (
                    (() => {
                      const filtered = menu.filter(
                        (item) =>
                          item.type === menuSection &&
                          (filterCategory === "all" ||
                            item.categoryId === filterCategory) &&
                          (lang === "am" && item.nameAm
                            ? item.nameAm
                            : item.nameEn
                          )
                            .toLowerCase()
                            .includes(search.toLowerCase()) &&
                          (menuFilter === "all" ||
                            (menuFilter === "fasting"
                              ? item.fasting
                              : !item.fasting)),
                      );
                      const grouped: Record<string, AdminMenuItem[]> = {};
                      for (const it of filtered) {
                        const k = it.categoryId;
                        (grouped[k] ??= []).push(it);
                      }
                      return Object.entries(grouped).map(([catId, items]) => {
                        const cat = categories.find((c) => c.id === catId);
                        return (
                          <div className="menu-group" key={catId}>
                            <div className="menu-group-head">
                              {cat
                                ? lang === "am" && cat.nameAm
                                  ? cat.nameAm
                                  : cat.nameEn
                                : catId}{" "}
                              <span>{items.length}</span>
                            </div>
                            {items.map((item) => {
                              const name =
                                lang === "am" && item.nameAm
                                  ? item.nameAm
                                  : item.nameEn;
                              return (
                                <motion.div
                                  layout
                                  className={`menu-card ${!item.available ? "sold-out" : ""}`}
                                  key={item.id}
                                >
                                  <div className="menu-card-thumb">
                                    {item.imageUrl ? (
                                      <img
                                        src={item.imageUrl}
                                        alt=""
                                        loading="lazy"
                                      />
                                    ) : (
                                      <FileImage size={18} />
                                    )}
                                  </div>
                                  <div className="menu-card-info">
                                    <strong>{name}</strong>
                                    <span>
                                      {money(item.price)}
                                      {item.fasting && (
                                        <em className="fasting-tag">
                                          {t("fasting")}
                                        </em>
                                      )}
                                      {!item.available && (
                                        <em className="sold-out-badge">
                                          Sold out
                                        </em>
                                      )}
                                    </span>
                                  </div>
                                  <div className="menu-card-actions">
                                    <label
                                      className="switch-label"
                                      aria-label={t("available")}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={item.available}
                                        onChange={() => toggleAvailable(item)}
                                      />
                                      <span className="switch-track" />
                                    </label>
                                    <small className="switch-state">
                                      {item.available
                                        ? lang === "am"
                                          ? "ይገኛል"
                                          : "Available"
                                        : lang === "am"
                                          ? "አልቋል"
                                          : "Sold out"}
                                    </small>
                                    <button
                                      className="button subtle row-edit"
                                      aria-label={t("edit")}
                                      onClick={() => {
                                        setEditingMenu(item);
                                        setSelectedCategory(item.categoryId);
                                        setMenuType(
                                          item.fasting
                                            ? "fasting"
                                            : "non-fasting",
                                        );
                                        setSizes(item.sizes || []);
                                        setAddons(item.addOns || []);
                                        setImagePreview(item.imageUrl || "");
                                        setModal("menu");
                                      }}
                                    >
                                      <Pencil size={15} />
                                    </button>
                                  </div>
                                </motion.div>
                              );
                            })}
                          </div>
                        );
                      });
                    })()
                  )}
                </div>
              </>
            )}
            {toast && <div className="login-notice">{toast}</div>}
          </section>
        )}
        {route === "banner" && (
          <BannerPage
            banners={banners}
            lang={lang}
            t={t}
            setBanners={setBanners}
            onAdd={() => {
              setEditingBanner(null);
              setModal("banner");
            }}
            onEdit={(b) => {
              setEditingBanner(b);
              setModal("banner");
            }}
            onDelete={(id) => setDeleteConfirm({ kind: "banner", id })}
          />
        )}
      </main>
      <nav className="bottom-nav" aria-label={t("adminNavigation")}>
        {tabs.map(({ href, key, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={route === key ? "nav-item active" : "nav-item"}
          >
            <Icon size={19} strokeWidth={route === key ? 2.2 : 1.7} />
            <span>{t(key)}</span>
          </Link>
        ))}
      </nav>
      {modal && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="modal-panel">
            <div className="modal-header">
              <div>
                <span className="eyebrow">
                  BILSHAKE / {t(route as TranslationKey).toUpperCase()}
                </span>
                <h2>
                  {modal === "delivery"
                    ? t("newOrder")
                    : modal === "menu"
                      ? editingMenu
                        ? t("edit")
                        : t("addItem")
                      : editingBanner
                        ? t("edit")
                        : t("addBanner")}
                </h2>
              </div>
              <button
                className="icon-button"
                onClick={closeModal}
                aria-label={t("cancel")}
              >
                <X size={19} />
              </button>
            </div>
            {modal === "delivery" && (
              <form
                onSubmit={submitDelivery}
                onChange={() => formError && setFormError("")}
                className="form-content"
              >
                <div className="form-grid">
                  <label>
                    {t("phone")} *
                    <input name="phone" type="tel" placeholder="+251 9..." />
                  </label>
                  <label>
                    {t("location")} *
                    <input name="location" placeholder={t("locationExample")} />
                  </label>
                </div>
                <div className="field-title">{t("selectItems")} *</div>
                <div
                  className="pick-list"
                  onClick={() => formError && setFormError("")}
                >
                  {menu
                    .filter((i) => i.available)
                    .map((item) => (
                      <div className="pick-row" key={item.id}>
                        <span>
                          {lang === "am" && item.nameAm
                            ? item.nameAm
                            : item.nameEn}
                          <small>{money(item.price)}</small>
                        </span>
                        <div className="quantity">
                          <button
                            type="button"
                            aria-label={t("decrease")}
                            onClick={() => {
                              setCounts({
                                ...counts,
                                [item.id]: Math.max(
                                  0,
                                  (counts[item.id] || 0) - 1,
                                ),
                              });
                              setManualTotal(null);
                            }}
                          >
                            <Minus size={15} />
                          </button>
                          <b>{counts[item.id] || 0}</b>
                          <button
                            type="button"
                            aria-label={t("increase")}
                            onClick={() => {
                              setCounts({
                                ...counts,
                                [item.id]: (counts[item.id] || 0) + 1,
                              });
                              setManualTotal(null);
                            }}
                          >
                            <Plus size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
                <label>
                  {t("notes")}
                  <textarea
                    name="notes"
                    rows={2}
                    placeholder={t("notesPlaceholder")}
                  />
                </label>
                <label>
                  {t("total")} · ETB
                  <input
                    name="total"
                    type="number"
                    min="0"
                    value={manualTotal ?? subtotal}
                    onChange={(e) => setManualTotal(Number(e.target.value))}
                  />
                </label>
                {formError && (
                  <p className="form-error" role="alert">
                    {formError}
                  </p>
                )}
                <div className="modal-actions">
                  <button
                    type="button"
                    className="button subtle"
                    onClick={closeModal}
                  >
                    {t("cancel")}
                  </button>
                  <button className="button primary" type="submit">
                    {t("save")}
                  </button>
                </div>
              </form>
            )}
            {modal === "menu" && (
              <form onSubmit={saveMenu} className="form-content menu-form">
                <section className="form-section">
                  <h3>{lang === "am" ? "መሠረታዊ" : "Basics"}</h3>
                  <label>
                    {t("englishName")} *
                    <input
                      name="name"
                      required
                      defaultValue={editingMenu?.nameEn}
                    />
                  </label>
                  <label>
                    {t("amharicName")}
                    <input name="am" defaultValue={editingMenu?.nameAm} />
                  </label>
                  <label>
                    Description
                    <input
                      name="description"
                      defaultValue={editingMenu?.descriptionEn}
                    />
                  </label>
                  <label>
                    Ingredients (comma separated)
                    <input
                      name="ingredients"
                      defaultValue={editingMenu?.ingredients?.join(", ")}
                    />
                  </label>
                </section>
                <section className="form-section">
                  <h3>{lang === "am" ? "ዋጋ እና አማራጭ" : "Price and options"}</h3>
                  <div className="form-grid menu-form-grid">
                    <CategoryPicker
                      categories={categories}
                      value={selectedCategory}
                      lang={lang}
                      t={t}
                      onChange={setSelectedCategory}
                      onAdd={() => {
                        setCategoryError(false);
                        setCategoryDialog(true);
                      }}
                    />
                    <input
                      type="hidden"
                      name="category"
                      value={selectedCategory}
                    />
                    <label>
                      {t("price")} · ETB
                      <input
                        className="field-control"
                        name="price"
                        type="number"
                        min="0"
                        required
                        defaultValue={editingMenu?.price}
                      />
                    </label>
                  </div>
                  <fieldset className="type-field">
                    <legend>{t("type")}</legend>
                    <div
                      className={`segmented two-segments ${menuType === "fasting" ? "segment-first" : "segment-second"}`}
                      role="group"
                      aria-label={t("type")}
                    >
                      <span className="segment-pill" aria-hidden="true" />
                      <button
                        type="button"
                        className={menuType === "fasting" ? "active" : ""}
                        aria-pressed={menuType === "fasting"}
                        onClick={() => setMenuType("fasting")}
                      >
                        {menuType === "fasting" && <Check size={12} />}
                        {t("fasting")}
                      </button>
                      <button
                        type="button"
                        className={menuType === "non-fasting" ? "active" : ""}
                        aria-pressed={menuType === "non-fasting"}
                        onClick={() => setMenuType("non-fasting")}
                      >
                        {menuType === "non-fasting" && <Check size={12} />}
                        {t("nonFasting")}
                      </button>
                    </div>
                  </fieldset>
                  <OptionSection
                    title={t("sizesTitle")}
                    entries={sizes}
                    setEntries={setSizes}
                    t={t}
                  />
                  <OptionSection
                    title={t("addonsTitle")}
                    entries={addons}
                    setEntries={setAddons}
                    t={t}
                  />
                </section>
                <section className="form-section">
                  <h3>{lang === "am" ? "ምስል" : "Image"}</h3>
                  <div className="photo-upload">
                    <FileImage size={21} />
                    <span>{t("uploadPhoto")}</span>
                    {imagePreview && (
                      <img
                        src={imagePreview}
                        alt=""
                        className="upload-preview"
                      />
                    )}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      aria-label={t("uploadPhoto")}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadImage(f);
                      }}
                    />
                    {uploading && <span>Uploading…</span>}
                  </div>
                </section>
                <section className="form-section">
                  <h3>{lang === "am" ? "ተጨማሪ" : "Extras"}</h3>
                  <label>
                    Sort order
                    <input
                      name="sortOrder"
                      type="number"
                      min="0"
                      defaultValue={editingMenu?.sortOrder ?? 0}
                    />
                  </label>
                  <label>
                    Suggested drinks (comma separated drink ids)
                    <input
                      name="suggestedDrinks"
                      defaultValue={editingMenu?.suggestedDrinkIds?.join(", ")}
                    />
                  </label>
                  <label className="check-row">
                    <input
                      type="checkbox"
                      name="fasting"
                      defaultChecked={editingMenu?.fasting}
                    />
                    {t("fasting")}
                  </label>
                  <label className="check-row">
                    <input
                      type="checkbox"
                      name="available"
                      defaultChecked={editingMenu?.available ?? true}
                    />
                    {t("available")}
                  </label>
                </section>
                {formError && (
                  <p className="form-error" role="alert">
                    {formError}
                  </p>
                )}
                {editingMenu && (
                  <button
                    type="button"
                    className="delete-link"
                    onClick={() =>
                      setDeleteConfirm({ kind: "menu", id: editingMenu.id })
                    }
                  >
                    {t("delete")}
                  </button>
                )}
                <div className="modal-actions menu-form-actions">
                  <button
                    type="button"
                    className="button subtle"
                    onClick={closeModal}
                  >
                    {t("cancel")}
                  </button>
                  <button className="button primary" type="submit">
                    {t("saveChanges")}
                  </button>
                </div>
              </form>
            )}
            {modal === "banner" && (
              <form onSubmit={saveBanner} className="form-content">
                <div className="photo-upload">
                  <FileImage size={21} />
                  <span>{t("uploadPhoto")}</span>
                  <input
                    type="file"
                    accept="image/*"
                    aria-label={t("uploadPhoto")}
                  />
                </div>
                <label>
                  {t("englishText")} *
                  <textarea
                    name="title"
                    rows={2}
                    defaultValue={editingBanner?.title}
                  />
                </label>
                <label>
                  {t("amharicText")}
                  <textarea
                    name="am"
                    rows={2}
                    defaultValue={editingBanner?.am}
                  />
                </label>
                <div className="form-grid">
                  <label>
                    {t("showFrom")}
                    <input
                      type="date"
                      name="from"
                      defaultValue={editingBanner?.from}
                    />
                  </label>
                  <label>
                    {t("hideAfter")}
                    <input
                      type="date"
                      name="until"
                      defaultValue={editingBanner?.until}
                    />
                  </label>
                </div>
                <label className="check-row">
                  <input
                    type="checkbox"
                    name="active"
                    defaultChecked={editingBanner?.active ?? true}
                  />
                  {t("available")}
                </label>
                <div className="modal-actions">
                  <button
                    type="button"
                    className="button subtle"
                    onClick={closeModal}
                  >
                    {t("cancel")}
                  </button>
                  <button className="button primary" type="submit">
                    {t("saveChanges")}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
      {categoryDialog && (
        <div
          className="mini-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCategoryDialog(false);
          }}
        >
          <form
            className="mini-modal"
            onSubmit={async (event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const nameEn = String(data.get("categoryName") || "").trim();
              if (!nameEn) {
                setCategoryError(true);
                return;
              }
              const nameAm = String(data.get("categoryAm") || "").trim();
              const catType = menuType === "fasting" ? "food" : "food";
              try {
                const res = await fetch("/api/admin/menu/categories", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ nameEn, nameAm, type: catType }),
                });
                if (!res.ok) {
                  setCategoryError(true);
                  return;
                }
                const { id } = await res.json();
                setCategories((current) => [
                  ...current,
                  { id, nameEn, nameAm, type: catType },
                ]);
                setSelectedCategory(id);
                setCategoryDialog(false);
              } catch (e) {
                setCategoryError(true);
              }
            }}
          >
            <h3>{t("addCategory")}</h3>
            <label>
              {t("categoryEnglish")}
              <input
                autoFocus
                name="categoryName"
                onChange={() => setCategoryError(false)}
              />
            </label>
            {categoryError && (
              <p className="form-error" role="alert">
                {t("nameRequired")}
              </p>
            )}
            <label>
              {t("categoryAmharic")}
              <input name="categoryAm" />
            </label>
            <div className="modal-actions">
              <button
                type="button"
                className="button subtle"
                onClick={() => setCategoryDialog(false)}
              >
                {t("cancel")}
              </button>
              <button className="button primary" type="submit">
                {t("add")}
              </button>
            </div>
          </form>
        </div>
      )}
      {deleteConfirm !== null && (
        <div className="modal-backdrop">
          <div
            className="confirm-box"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            aria-describedby="delete-description"
          >
            <h2 id="delete-title">{t("areYouSure")}</h2>
            <p id="delete-description">
              {deleteConfirm.kind === "banner"
                ? t("deleteBannerPrompt")
                : t("deleteItemPrompt")}
            </p>
            <div className="modal-actions">
              <button
                className="button subtle"
                type="button"
                onClick={() => setDeleteConfirm(null)}
              >
                {t("cancel")}
              </button>
              <button
                className="button danger"
                type="button"
                onClick={async () => {
                  if (deleteConfirm.kind === "menu") {
                    try {
                      const res = await fetch("/api/admin/menu/items", {
                        method: "DELETE",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ id: deleteConfirm.id }),
                      });
                      if (!res.ok) {
                        const e = await res.json().catch(() => ({}));
                        setToast(e.error || "Delete blocked");
                        setTimeout(() => setToast(""), 3000);
                        setDeleteConfirm(null);
                        return;
                      }
                      setMenu((prev) =>
                        prev.filter((i) => i.id !== deleteConfirm.id),
                      );
                      setToast("Deleted");
                      setTimeout(() => setToast(""), 2000);
                    } catch {
                      setToast("Delete failed");
                      setTimeout(() => setToast(""), 2000);
                    }
                  } else
                    setBanners((prev) =>
                      prev.filter((b) => b.id !== Number(deleteConfirm.id)),
                    );
                  setDeleteConfirm(null);
                  closeModal();
                }}
              >
                {t(deleteConfirm.kind === "banner" ? "deleteBanner" : "delete")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
function OrderCard({
  order,
  lang,
  t,
  expanded,
  onExpand,
  onPay,
  onStatus,
}: {
  order: Order;
  lang: Language;
  t: (key: TranslationKey) => string;
  expanded: boolean;
  onExpand: () => void;
  onPay: () => void;
  onStatus: (status: OrderStatus) => void;
}) {
  return (
    <article
      className={`order-card ${order.status === "ready" ? "order-ready" : ""}`}
    >
      <div className="order-top">
        <div className="order-number">
          <strong>#{order.number}</strong>
          <span>
            <Clock3 size={13} />
            {order.time}
          </span>
        </div>
        <button
          className={`payment-tag ${order.paid ? "is-paid" : "is-pending"}`}
          onClick={onPay}
          aria-label={`${order.paid ? t("paid") : t("pendingPayment")}. ${t("tapToChange")}. `}
        >
          {order.paid && <Check size={13} />}
          {order.paid ? t("paid") : t("pendingPayment")}
        </button>
      </div>
      <div className="order-meta">
        {order.type === "delivery" ? (
          <>
            <span>
              <MapPin size={14} />
              {order.location}
            </span>
            <span>{order.phone}</span>
          </>
        ) : (
          order.table && (
            <span className="table-tag">
              {t("table")} {order.table}
            </span>
          )
        )}
      </div>
      <div className="order-items">
        {order.items.map((item, i) => (
          <div key={`${item.name}-${i}`}>
            <span>
              <b>{item.qty}×</b>{" "}
              {lang === "am" && item.am ? item.am : item.name}
            </span>
            <strong>{money(item.qty * (item.price ?? 0))}</strong>
          </div>
        ))}
      </div>
      <div className="order-total">
        <span>{t("total")}</span>
        <strong>{money(order.total)}</strong>
      </div>
      <button className="details-button" onClick={onExpand}>
        {expanded ? t("hideDetails") : t("details")}
        {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
      </button>
      {expanded && (
        <div className="order-extra">
          {order.phone && order.type === "delivery" && (
            <p>
              <span>{t("phone")}</span>
              {order.phone}
            </p>
          )}
          {order.location && order.type === "delivery" && (
            <p>
              <span>{t("location")}</span>
              {order.location}
            </p>
          )}
          {order.notes && (
            <p>
              <span>{t("notes")}</span>
              {order.notes}
            </p>
          )}
          {order.items.map((i) => (
            <p key={i.name}>
              <span>{i.name}</span>
              {[i.size, ...(i.addons || [])].filter(Boolean).join(" · ")}
            </p>
          ))}
        </div>
      )}
      <div className="status-controls">
        {statuses.map((s) => (
          <button
            key={s.value}
            className={`status-button status-${s.value} ${order.status === s.value ? "chosen" : ""}`}
            onClick={() => onStatus(s.value)}
            aria-pressed={order.status === s.value}
          >
            <span lang="am">{s.am}</span>
            <small>{s.en}</small>
            {s.value === "ready" && (
              <Check className="status-check" size={14} />
            )}
          </button>
        ))}
      </div>
    </article>
  );
}
function EmptyState({ text, hint }: { text: string; hint: string }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <ReceiptText size={22} />
      </div>
      <strong>{text}</strong>
      <span>{hint}</span>
    </div>
  );
}
function CategoryPicker({
  categories,
  value,
  lang,
  t,
  onChange,
  onAdd,
}: {
  categories: { id: string; nameEn: string; nameAm: string; type: string }[];
  value: string;
  lang: Language;
  t: (key: TranslationKey) => string;
  onChange: (v: string) => void;
  onAdd: () => void;
}) {
  return (
    <div className="category-picker">
      <div className="category-picker-row">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={t("categoryEnglish")}
        >
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {lang === "am" && c.nameAm ? c.nameAm : c.nameEn}
            </option>
          ))}
        </select>
        <button type="button" className="button subtle" onClick={onAdd}>
          <Plus size={15} />
          {t("addCategory")}
        </button>
      </div>
    </div>
  );
}
function OptionSection({
  title,
  entries,
  setEntries,
  t,
}: {
  title: string;
  entries: MenuOption[];
  setEntries: (v: MenuOption[]) => void;
  t: (key: TranslationKey) => string;
}) {
  return (
    <fieldset className="option-section">
      <legend>{title}</legend>
      {entries.map((e, i) => (
        <div className="option-row" key={i}>
          <input
            value={e.name}
            placeholder={t("englishName")}
            onChange={(ev) => {
              const next = [...entries];
              next[i] = { ...next[i], name: ev.target.value };
              setEntries(next);
            }}
          />
          <input
            type="number"
            min="0"
            value={e.price ?? ""}
            placeholder="0"
            onChange={(ev) => {
              const next = [...entries];
              next[i] = {
                ...next[i],
                price:
                  ev.target.value === "" ? undefined : Number(ev.target.value),
              };
              setEntries(next);
            }}
          />
          <button
            type="button"
            className="icon-button"
            aria-label={t("delete")}
            onClick={() => setEntries(entries.filter((_, j) => j !== i))}
          >
            <X size={15} />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="button subtle"
        onClick={() => setEntries([...entries, { name: "" }])}
      >
        <Plus size={15} />
        {t("add")}
      </button>
    </fieldset>
  );
}
function formatBannerDate(value: string, lang: Language) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  return new Intl.DateTimeFormat(lang === "am" ? "am-ET" : "en-GB", {
    day: "numeric",
    month: "short",
  }).format(new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}
function BannerPage({
  banners,
  lang,
  t,
  setBanners,
  onAdd,
  onEdit,
  onDelete,
}: {
  banners: Banner[];
  lang: Language;
  t: (key: TranslationKey) => string;
  setBanners: (banners: Banner[]) => void;
  onAdd: () => void;
  onEdit: (banner: Banner) => void;
  onDelete: (id: number) => void;
}) {
  const active = banners.filter((b) => b.active),
    [slide, setSlide] = useState(0);
  useEffect(() => {
    if (active.length < 2) return;
    const interval = window.setInterval(
      () => setSlide((current) => (current + 1) % active.length),
      5000,
    );
    return () => window.clearInterval(interval);
  }, [active.length]);
  return (
    <section className="banner-content route-transition">
      <div
        className="banner-preview"
        style={{
          backgroundColor:
            active[slide % Math.max(1, active.length)]?.color || "#f4f1ed",
        }}
      >
        <span className="preview-eyebrow">BILSHAKE · {t("restaurant")}</span>
        <strong>
          {active.length
            ? lang === "am"
              ? active[slide % active.length]?.am
              : active[slide % active.length]?.title
            : t("noActiveBanner")}
        </strong>
        <span className="preview-sub">{t("lightMeal")}</span>
        <div className="preview-dots">
          {active.map((b, i) => (
            <button
              key={b.id}
              aria-label={`${t("showBanner")} ${i + 1}`}
              onClick={() => setSlide(i)}
              className={
                slide % Math.max(1, active.length) === i ? "active" : ""
              }
            />
          ))}
        </div>
      </div>
      <div className="banner-toolbar">
        <div>
          <h2>
            {t("banner")}{" "}
            <span>
              {banners.length} {t("of")} 5
            </span>
          </h2>
          <p>
            {active.length} {t("activeBanners")}
          </p>
        </div>
        <button
          disabled={banners.length >= 5}
          className="button primary"
          onClick={onAdd}
        >
          <Plus size={17} />
          {t("addBanner")}
        </button>
      </div>
      <div className="banner-list">
        {banners.map((banner, i) => (
          <div className="banner-row" key={banner.id}>
            <div
              className="banner-thumb"
              style={{ backgroundColor: banner.color }}
            >
              <span>{lang === "am" ? banner.am : banner.title}</span>
            </div>
            <div className="banner-info">
              <strong>{lang === "am" ? banner.am : banner.title}</strong>
              <span>
                {banner.from &&
                  `${t("from")} ${formatBannerDate(banner.from, lang)} · `}
                {banner.until
                  ? `${t("till")} ${formatBannerDate(banner.until, lang)}`
                  : t("available")}
              </span>
            </div>
            <label className="switch-label" aria-label={t("available")}>
              <input
                type="checkbox"
                checked={banner.active}
                onChange={() =>
                  setBanners(
                    banners.map((b) =>
                      b.id === banner.id ? { ...b, active: !b.active } : b,
                    ),
                  )
                }
              />
              <span className="switch-track" />
            </label>
            <div className="reorder">
              <button
                aria-label={t("moveUp")}
                disabled={i === 0}
                onClick={() => {
                  const arr = [...banners];
                  [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
                  setBanners(arr);
                }}
              >
                <ArrowUp size={15} />
              </button>
              <button
                aria-label={t("moveDown")}
                disabled={i === banners.length - 1}
                onClick={() => {
                  const arr = [...banners];
                  [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
                  setBanners(arr);
                }}
              >
                <ArrowDown size={15} />
              </button>
            </div>
            <button
              className="button subtle row-edit"
              onClick={() => onEdit(banner)}
              aria-label={t("edit")}
            >
              {t("edit")}
            </button>
            <button
              className="icon-button muted-icon"
              onClick={() => onDelete(banner.id)}
              aria-label={t("deleteBanner")}
            >
              <X size={17} />
            </button>
          </div>
        ))}
      </div>
      <p className="banner-footnote">{t("bannerRotationNotice")}</p>
    </section>
  );
}
