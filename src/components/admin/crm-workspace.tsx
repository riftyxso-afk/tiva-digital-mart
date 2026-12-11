"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
  Check,
  Download,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { deleteCrmCustomerAction, upsertCrmCustomerAction } from "@/lib/actions/crm";
import { formatRupiah } from "@/lib/format";
import { whatsappUrl } from "@/lib/whatsapp";
import type { CrmCustomer, CrmSegment } from "@/types/store";

const segmentStyle: Record<CrmSegment, { label: string; bg: string; fg: string }> = {
  vip: { label: "VIP", bg: "bg-[#EEF1FD]", fg: "text-[#1B2CC1]" },
  repeat: { label: "Repeat", bg: "bg-[#ECFDF5]", fg: "text-[#15803D]" },
  followup: { label: "Follow-Up", bg: "bg-[#FFFBEB]", fg: "text-[#B45309]" },
  leads: { label: "Leads", bg: "bg-[#F0F2F7]", fg: "text-[#3F3F46]" },
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function CrmWorkspace({ initialCustomers }: { initialCustomers: CrmCustomer[] }) {
  const [customers, setCustomers] = useState<CrmCustomer[]>(initialCustomers);
  const [segmentFilter, setSegmentFilter] = useState<"all" | CrmSegment>("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string>(initialCustomers[0]?.id ?? "");
  const [editingNote, setEditingNote] = useState<string>(initialCustomers[0]?.notes ?? "");
  const [newTag, setNewTag] = useState("");
  const [showTagInput, setShowTagInput] = useState(false);
  const [modalMode, setModalMode] = useState<null | "create" | "edit">(null);
  const [toast, setToast] = useState("");
  const [isPending, startTransition] = useTransition();

  const [formState, setFormState] = useState({
    id: "",
    name: "",
    phone: "",
    email: "",
    city: "",
    segment: "leads" as CrmSegment,
    tagsText: "",
    notes: "",
  });

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedId) ?? customers[0] ?? null,
    [customers, selectedId],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      const matchSeg = segmentFilter === "all" || c.segment === segmentFilter;
      const matchQ =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.email ?? "").toLowerCase().includes(q) ||
        (c.city ?? "").toLowerCase().includes(q);
      return matchSeg && matchQ;
    });
  }, [customers, segmentFilter, search]);

  const vipAndRepeat = customers.filter((c) => c.segment === "vip" || c.segment === "repeat").length;
  const followUpCount = customers.filter((c) => c.segment === "followup").length;
  const avgLtv = customers.length
    ? Math.round(customers.reduce((s, c) => s + c.total_spent, 0) / customers.length)
    : 0;

  function showNotice(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2400);
  }

  function selectCustomer(c: CrmCustomer) {
    setSelectedId(c.id);
    setEditingNote(c.notes ?? "");
    setShowTagInput(false);
    setNewTag("");
  }

  function openCreateModal() {
    setFormState({
      id: "",
      name: "",
      phone: "",
      email: "",
      city: "",
      segment: "leads",
      tagsText: "Leads Baru",
      notes: "",
    });
    setModalMode("create");
  }

  function openEditModal(c: CrmCustomer) {
    setFormState({
      id: c.id,
      name: c.name,
      phone: c.phone,
      email: c.email ?? "",
      city: c.city ?? "",
      segment: c.segment,
      tagsText: (c.tags ?? []).join(", "),
      notes: c.notes ?? "",
    });
    setModalMode("edit");
  }

  function handleSaveCustomer(event: React.FormEvent) {
    event.preventDefault();
    const tags = formState.tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    startTransition(async () => {
      const existing = customers.find((c) => c.id === formState.id);
      const res = await upsertCrmCustomerAction({
        id: formState.id || undefined,
        name: formState.name,
        phone: formState.phone,
        email: formState.email || null,
        city: formState.city || null,
        segment: formState.segment,
        tags,
        notes: formState.notes || null,
        total_orders: existing?.total_orders ?? 0,
        total_spent: existing?.total_spent ?? 0,
      });

      if (!res.ok) {
        showNotice(res.error || "Gagal menyimpan pelanggan.");
        return;
      }

      const savedId = res.id ?? formState.id ?? `crm-${Date.now()}`;
      const updatedCustomer: CrmCustomer = {
        id: savedId,
        name: formState.name.trim(),
        phone: formState.phone.trim(),
        email: formState.email.trim() || null,
        city: formState.city.trim() || null,
        segment: formState.segment,
        tags,
        notes: formState.notes.trim() || null,
        total_orders: existing?.total_orders ?? 0,
        total_spent: existing?.total_spent ?? 0,
        token_claims: existing?.token_claims ?? 0,
        last_order_at: existing?.last_order_at ?? null,
        created_at: existing?.created_at ?? new Date().toISOString(),
        recent_orders: existing?.recent_orders ?? [],
      };

      setCustomers((prev) =>
        modalMode === "edit"
          ? prev.map((c) => (c.id === formState.id ? updatedCustomer : c))
          : [updatedCustomer, ...prev],
      );
      setSelectedId(savedId);
      setEditingNote(updatedCustomer.notes ?? "");
      setModalMode(null);
      showNotice(modalMode === "edit" ? "Profil pelanggan diperbarui." : "Pelanggan CRM baru ditambahkan.");
    });
  }

  function handleDeleteCustomer(id: string) {
    startTransition(async () => {
      const res = await deleteCrmCustomerAction(id);
      if (!res.ok) {
        showNotice(res.error || "Gagal menghapus pelanggan.");
        return;
      }
      const next = customers.filter((c) => c.id !== id);
      setCustomers(next);
      if (selectedId === id && next[0]) {
        setSelectedId(next[0].id);
        setEditingNote(next[0].notes ?? "");
      }
      showNotice("Pelanggan dihapus dari CRM.");
    });
  }

  function handleSaveQuickNote() {
    if (!selectedCustomer) return;
    startTransition(async () => {
      await upsertCrmCustomerAction({
        id: selectedCustomer.id,
        name: selectedCustomer.name,
        phone: selectedCustomer.phone,
        email: selectedCustomer.email,
        city: selectedCustomer.city,
        segment: selectedCustomer.segment,
        tags: selectedCustomer.tags,
        notes: editingNote,
        total_orders: selectedCustomer.total_orders,
        total_spent: selectedCustomer.total_spent,
      });
      setCustomers((prev) =>
        prev.map((c) => (c.id === selectedCustomer.id ? { ...c, notes: editingNote } : c)),
      );
      showNotice("Catatan admin CRM disimpan.");
    });
  }

  function handleAddTag() {
    if (!selectedCustomer || !newTag.trim()) return;
    const clean = newTag.trim();
    if (selectedCustomer.tags.includes(clean)) {
      setNewTag("");
      setShowTagInput(false);
      return;
    }
    const nextTags = [...selectedCustomer.tags, clean];
    setCustomers((prev) =>
      prev.map((c) => (c.id === selectedCustomer.id ? { ...c, tags: nextTags } : c)),
    );
    setNewTag("");
    setShowTagInput(false);
    startTransition(async () => {
      await upsertCrmCustomerAction({
        id: selectedCustomer.id,
        name: selectedCustomer.name,
        phone: selectedCustomer.phone,
        email: selectedCustomer.email,
        city: selectedCustomer.city,
        segment: selectedCustomer.segment,
        tags: nextTags,
        notes: selectedCustomer.notes,
        total_orders: selectedCustomer.total_orders,
        total_spent: selectedCustomer.total_spent,
      });
    });
  }

  function handleRemoveTag(tag: string) {
    if (!selectedCustomer) return;
    const nextTags = selectedCustomer.tags.filter((t) => t !== tag);
    setCustomers((prev) =>
      prev.map((c) => (c.id === selectedCustomer.id ? { ...c, tags: nextTags } : c)),
    );
    startTransition(async () => {
      await upsertCrmCustomerAction({
        id: selectedCustomer.id,
        name: selectedCustomer.name,
        phone: selectedCustomer.phone,
        email: selectedCustomer.email,
        city: selectedCustomer.city,
        segment: selectedCustomer.segment,
        tags: nextTags,
        notes: selectedCustomer.notes,
        total_orders: selectedCustomer.total_orders,
        total_spent: selectedCustomer.total_spent,
      });
    });
  }

  function exportContactsCsv() {
    const header = ["Name", "WhatsApp", "Email", "City", "Segment", "Tags", "Orders", "Total Spent"];
    const rows = customers.map((c) => [
      `"${c.name.replaceAll('"', '""')}"`,
      c.phone,
      c.email ?? "",
      c.city ?? "",
      c.segment,
      `"${c.tags.join("; ")}"`,
      c.total_orders,
      c.total_spent,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `crestt-crm-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#18181B] sm:text-[28px]">Customer CRM</h1>
          <p className="mt-1 text-sm text-[#71717A]">
            Kelola database pelanggan, segmentasi VIP, riwayat pembelian, dan follow-up WhatsApp terpusat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={exportContactsCsv}
            className="pressable inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E8EBF1] bg-white px-4 text-xs font-bold text-[#18181B] shadow-xs hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1]"
          >
            <Download size={14} />
            <span>Export Kontak</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="pressable inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1B2CC1] px-5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(27,44,193,0.24)] hover:bg-[#142094]"
          >
            <Plus size={14} />
            <span>Tambah Customer</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="tdm-slide-in flex items-center gap-2 rounded-2xl border border-[#BBF7D0] bg-[#ECFDF5] px-4 py-2.5 text-xs font-bold text-[#15803D]">
          <Check size={15} />
          <span>{toast}</span>
        </div>
      )}

      {/* Top 4-KPI Strip */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[20px] bg-gradient-to-br from-[#1B2CC1] to-[#3B5BFF] p-4 text-white shadow-[0_10px_24px_-4px_rgba(27,44,193,0.3)]">
          <p className="text-xs font-semibold text-[#E0E7FF]">Total Pelanggan CRM</p>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-2xl font-extrabold tabular-nums">{customers.length}</span>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold">Live DB</span>
          </div>
        </div>

        <div className="rounded-[20px] border border-[#E8EBF1] bg-white p-4 shadow-[0_4px_16px_rgba(15,23,42,0.03)]">
          <p className="text-xs font-semibold text-[#71717A]">VIP &amp; Repeat Buyers</p>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-2xl font-extrabold text-[#18181B] tabular-nums">{vipAndRepeat}</span>
            <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D] tabular-nums">
              {customers.length ? Math.round((vipAndRepeat / customers.length) * 100) : 0}% rate
            </span>
          </div>
        </div>

        <div className="rounded-[20px] border border-[#E8EBF1] bg-white p-4 shadow-[0_4px_16px_rgba(15,23,42,0.03)]">
          <p className="text-xs font-semibold text-[#71717A]">Avg. Lifetime Value</p>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-2xl font-extrabold text-[#18181B] tabular-nums">{formatRupiah(avgLtv)}</span>
            <span className="rounded-full bg-[#EEF1FD] px-2.5 py-0.5 text-[11px] font-bold text-[#1B2CC1]">Rata-rata</span>
          </div>
        </div>

        <div className="rounded-[20px] border border-[#E8EBF1] bg-white p-4 shadow-[0_4px_16px_rgba(15,23,42,0.03)]">
          <p className="text-xs font-semibold text-[#71717A]">Follow-Up WA Aktif</p>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-2xl font-extrabold text-[#18181B] tabular-nums">{followUpCount}</span>
            <span className="rounded-full bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-bold text-[#B45309]">
              Prioritas
            </span>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid gap-4 xl:grid-cols-[1fr_400px]">
        {/* Left: Customer Directory */}
        <div className="rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["all", `Semua (${customers.length})`],
                  ["vip", "VIP"],
                  ["repeat", "Repeat Buyer"],
                  ["leads", "Leads Baru"],
                  ["followup", "Follow-Up WA"],
                ] as const
              ).map(([key, label]) => {
                const active = segmentFilter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSegmentFilter(key)}
                    className={`pressable rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                      active
                        ? "bg-[#18181B] text-white"
                        : key === "vip"
                          ? "bg-[#EEF1FD] text-[#1B2CC1] hover:bg-[#D2DBFA]"
                          : key === "followup"
                            ? "bg-[#FFFBEB] text-[#B45309]"
                            : "border border-[#E8EBF1] bg-[#F7F8FB] text-[#3F3F46] hover:border-[#1B2CC1]/30"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="relative">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#A1A1AA]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama / nomor WA..."
                className="h-9 w-52 rounded-full border border-[#E8EBF1] bg-[#F7F8FB] pl-9 pr-3 text-xs outline-none focus:border-[#1B2CC1] focus:bg-white"
              />
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <div className="min-w-[640px] space-y-1.5">
              <div className="grid grid-cols-[1fr_132px_90px_54px_108px_72px] items-center gap-2.5 rounded-xl bg-[#F7F8FB] px-3.5 py-2.5 text-[11px] font-bold text-[#71717A]">
                <span>Pelanggan</span>
                <span>WhatsApp</span>
                <span>Segmen</span>
                <span>Order</span>
                <span>Total LTV</span>
                <span>Aksi</span>
              </div>

              {filtered.map((customer) => {
                const isSelected = selectedCustomer?.id === customer.id;
                const seg = segmentStyle[customer.segment];
                return (
                  <div
                    key={customer.id}
                    onClick={() => selectCustomer(customer)}
                    className={`grid cursor-pointer grid-cols-[1fr_132px_90px_54px_108px_72px] items-center gap-2.5 rounded-[14px] border px-3.5 py-3 text-xs transition-colors ${
                      isSelected
                        ? "border-[#D2DBFA] bg-[#EEF1FD]/75"
                        : "border-[#E8EBF1] bg-white hover:bg-[#FAFBFD]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
                          isSelected ? "bg-[#1B2CC1] text-white" : "bg-[#EEF1FD] text-[#1B2CC1]"
                        }`}
                      >
                        {initials(customer.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-bold text-[#18181B]">{customer.name}</p>
                        <p className="truncate text-[10px] text-[#71717A]">{customer.email ?? customer.city ?? "-"}</p>
                      </div>
                    </div>

                    <span className="truncate font-mono text-[11px] text-[#3F3F46]">{customer.phone}</span>

                    <span>
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${seg.bg} ${seg.fg}`}>
                        {seg.label}
                      </span>
                    </span>

                    <span className="font-bold text-[#18181B] tabular-nums">{customer.total_orders}</span>

                    <span className="font-extrabold text-[#1B2CC1] tabular-nums">
                      {formatRupiah(customer.total_spent)}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditModal(customer);
                      }}
                      className="pressable inline-flex h-7 items-center justify-center rounded-full border border-[#E8EBF1] bg-[#F7F8FB] px-3 text-[11px] font-bold text-[#18181B] hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1]"
                    >
                      Edit
                    </button>
                  </div>
                );
              })}

              {filtered.length === 0 && (
                <div className="rounded-xl border border-dashed border-[#E8EBF1] py-10 text-center text-xs text-[#71717A]">
                  Belum ada pelanggan sesuai filter.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: 360° Customer CRM Drawer */}
        {selectedCustomer && (
          <aside className="flex flex-col gap-4 rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#1B2CC1] text-base font-extrabold text-white">
                  {initials(selectedCustomer.name)}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-extrabold text-[#18181B]">{selectedCustomer.name}</h2>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${segmentStyle[selectedCustomer.segment].bg} ${segmentStyle[selectedCustomer.segment].fg}`}
                    >
                      {segmentStyle[selectedCustomer.segment].label}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#71717A]">
                    {selectedCustomer.phone}
                    {selectedCustomer.city ? ` · ${selectedCustomer.city}` : ""}
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-label="Hapus pelanggan"
                onClick={() => handleDeleteCustomer(selectedCustomer.id)}
                className="pressable flex h-8 w-8 items-center justify-center rounded-full bg-[#FEF2F2] text-[#DC2626] hover:bg-[#DC2626] hover:text-white"
              >
                <Trash2 size={14} />
              </button>
            </div>

            {/* Quick CRM Actions */}
            <div className="grid grid-cols-2 gap-2">
              <a
                href={whatsappUrl(
                  `Halo Kak ${selectedCustomer.name}, dari admin Crestt Digital. Ada promo & update produk terbaru untuk kakak!`,
                  selectedCustomer.phone,
                )}
                target="_blank"
                rel="noreferrer"
                className="pressable inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#16A34A] text-xs font-bold text-white hover:bg-[#15803D]"
              >
                <MessageCircle size={14} />
                <span>Chat WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => openEditModal(selectedCustomer)}
                className="pressable inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#18181B] text-xs font-bold text-white hover:bg-[#27272A]"
              >
                <Pencil size={13} />
                <span>Edit Profil</span>
              </button>
            </div>

            {/* 3 Metric Cards */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-[#F7F8FB] p-3">
                <p className="text-[10px] font-medium text-[#71717A]">Total Order</p>
                <p className="mt-1 text-base font-extrabold text-[#18181B] tabular-nums">
                  {selectedCustomer.total_orders}×
                </p>
              </div>
              <div className="rounded-xl bg-[#F7F8FB] p-3">
                <p className="text-[10px] font-medium text-[#71717A]">Lifetime Value</p>
                <p className="mt-1 truncate text-sm font-extrabold text-[#1B2CC1] tabular-nums">
                  {formatRupiah(selectedCustomer.total_spent)}
                </p>
              </div>
              <div className="rounded-xl bg-[#F7F8FB] p-3">
                <p className="text-[10px] font-medium text-[#71717A]">Token Aktif</p>
                <p className="mt-1 text-base font-extrabold text-[#16A34A] tabular-nums">
                  {selectedCustomer.token_claims ?? 0} Claim
                </p>
              </div>
            </div>

            {/* Interactive Tags */}
            <div>
              <p className="text-[11px] font-bold text-[#71717A]">Label &amp; Segmen</p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {selectedCustomer.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full bg-[#EEF1FD] px-2.5 py-1 text-[11px] font-bold text-[#1B2CC1]"
                  >
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      aria-label={`Hapus tag ${tag}`}
                      className="text-[#1B2CC1]/60 hover:text-[#DC2626]"
                    >
                      <X size={11} />
                    </button>
                  </span>
                ))}

                {showTagInput ? (
                  <div className="flex items-center gap-1">
                    <input
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleAddTag()}
                      placeholder="Tag baru..."
                      className="h-7 w-24 rounded-full border border-[#1B2CC1] px-2.5 text-[11px] outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddTag}
                      className="rounded-full bg-[#1B2CC1] px-2 py-1 text-[10px] font-bold text-white"
                    >
                      OK
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowTagInput(true)}
                    className="rounded-full border border-[#E8EBF1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#71717A] hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1]"
                  >
                    + Tag
                  </button>
                )}
              </div>
            </div>

            {/* Editable Admin CRM Notes */}
            <div>
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold text-[#71717A]">Catatan Admin CRM</p>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={handleSaveQuickNote}
                  className="text-[11px] font-bold text-[#1B2CC1] hover:underline"
                >
                  Simpan catatan
                </button>
              </div>
              <textarea
                value={editingNote}
                onChange={(e) => setEditingNote(e.target.value)}
                rows={3}
                placeholder="Tulis catatan follow-up atau preferensi pelanggan..."
                className="mt-1.5 w-full rounded-xl border border-[#E8EBF1] bg-[#F7F8FB] p-3 text-xs leading-5 text-[#3F3F46] outline-none focus:border-[#1B2CC1] focus:bg-white"
              />
            </div>

            {/* Recent Transaction History */}
            <div>
              <p className="text-xs font-bold text-[#18181B]">Riwayat Transaksi Terbaru</p>
              <div className="mt-2 space-y-2">
                {(selectedCustomer.recent_orders ?? []).length === 0 ? (
                  <p className="rounded-xl bg-[#F7F8FB] p-3 text-xs text-[#71717A]">
                    Belum ada riwayat transaksi tercatat.
                  </p>
                ) : (
                  selectedCustomer.recent_orders?.map((ord) => (
                    <Link
                      key={ord.id}
                      href={`/admin/orders?selected=${encodeURIComponent(ord.id)}`}
                      className="pressable flex items-center justify-between gap-2 rounded-xl bg-[#F7F8FB] px-3 py-2.5 hover:bg-[#EEF1FD]/60"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#18181B]">{ord.product_name}</p>
                        <p className="text-[10px] text-[#71717A]">
                          {ord.order_number} · {ord.created_at}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-xs font-extrabold text-[#1B2CC1] tabular-nums">{formatRupiah(ord.total)}</p>
                        <p className="text-[10px] font-bold text-[#16A34A]">{ord.status}</p>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Create / Edit Customer CRUD Modal */}
      {modalMode && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px]"
        >
          <form
            onSubmit={handleSaveCustomer}
            className="tdm-pop w-full max-w-lg rounded-[26px] border border-[#E8EBF1] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#18181B]">
                {modalMode === "create" ? "Tambah Customer CRM" : "Edit Profil Customer"}
              </h2>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F4F5F8] text-[#71717A] hover:text-[#18181B]"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
              <label className="grid gap-1 text-xs font-bold text-[#3F3F46]">
                <span>Nama Lengkap</span>
                <input
                  required
                  value={formState.name}
                  onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                  placeholder="Raka Pratama"
                  className="input"
                />
              </label>

              <label className="grid gap-1 text-xs font-bold text-[#3F3F46]">
                <span>Nomor WhatsApp</span>
                <input
                  required
                  value={formState.phone}
                  onChange={(e) => setFormState((s) => ({ ...s, phone: e.target.value }))}
                  placeholder="6281290412201"
                  className="input font-mono"
                />
              </label>

              <label className="grid gap-1 text-xs font-bold text-[#3F3F46]">
                <span>Email</span>
                <input
                  type="email"
                  value={formState.email}
                  onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                  placeholder="raka@creator.id"
                  className="input"
                />
              </label>

              <label className="grid gap-1 text-xs font-bold text-[#3F3F46]">
                <span>Kota</span>
                <input
                  value={formState.city}
                  onChange={(e) => setFormState((s) => ({ ...s, city: e.target.value }))}
                  placeholder="Jakarta Selatan"
                  className="input"
                />
              </label>

              <label className="grid gap-1 text-xs font-bold text-[#3F3F46]">
                <span>Segmen CRM</span>
                <select
                  value={formState.segment}
                  onChange={(e) => setFormState((s) => ({ ...s, segment: e.target.value as CrmSegment }))}
                  className="input"
                >
                  <option value="vip">VIP</option>
                  <option value="repeat">Repeat Buyer</option>
                  <option value="leads">Leads Baru</option>
                  <option value="followup">Follow-Up WA</option>
                </select>
              </label>

              <label className="grid gap-1 text-xs font-bold text-[#3F3F46]">
                <span>Tags (pisahkan koma)</span>
                <input
                  value={formState.tagsText}
                  onChange={(e) => setFormState((s) => ({ ...s, tagsText: e.target.value }))}
                  placeholder="Creator, AI Pack, VIP"
                  className="input"
                />
              </label>

              <label className="grid gap-1 text-xs font-bold text-[#3F3F46] sm:col-span-2">
                <span>Catatan Admin</span>
                <textarea
                  rows={3}
                  value={formState.notes}
                  onChange={(e) => setFormState((s) => ({ ...s, notes: e.target.value }))}
                  placeholder="Catatan preferensi atau riwayat follow-up..."
                  className="input min-h-20"
                />
              </label>
            </div>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="pressable h-10 rounded-full border border-[#E8EBF1] bg-white px-5 text-xs font-bold text-[#3F3F46]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="pressable h-10 rounded-full bg-[#1B2CC1] px-6 text-xs font-bold text-white hover:bg-[#142094] disabled:opacity-60"
              >
                {isPending ? "Menyimpan..." : "Simpan Customer"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
