"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Boxes,
  Calculator,
  Check,
  DownloadCloud,
  KeyRound,
  RefreshCw,
  Search,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  importSupplierProductsAction,
  loadSupplierCatalogAction,
  saveSupplierConfigAction,
} from "@/lib/actions/supplier";
import { formatRupiah } from "@/lib/format";
import type { PricingStrategy, RoundingMode, SupplierBalance, SupplierProduct } from "@/lib/supplier-prs";
import type { Category } from "@/types/store";

function computeClientPricing(
  costPrice: number,
  strategy: PricingStrategy,
  markupPercent: number,
  fixedProfit: number,
  rounding: RoundingMode,
  addCompareAtPrice: boolean,
) {
  const cost = Math.max(0, Math.round(costPrice));
  let rawSelling = cost;
  if (strategy === "smart_tier") {
    if (cost < 15000) rawSelling = Math.max(cost + 6000, Math.round(cost * 1.5));
    else if (cost < 50000) rawSelling = Math.round(cost * 1.35);
    else if (cost < 150000) rawSelling = Math.round(cost * 1.25);
    else rawSelling = Math.round(cost * 1.2);
  } else if (strategy === "percent") {
    rawSelling = Math.round(cost * (1 + Math.max(0, markupPercent) / 100));
  } else {
    rawSelling = cost + Math.max(0, Math.round(fixedProfit));
  }

  let sellingPrice = rawSelling;
  if (rounding === "round_1000") {
    sellingPrice = Math.ceil(rawSelling / 1000) * 1000;
  } else if (rounding === "nice_900") {
    if (rawSelling >= 10000) {
      const thousands = Math.ceil(rawSelling / 1000);
      const endsWith = thousands % 10;
      const adjusted = endsWith <= 5 && thousands >= 15 ? thousands - endsWith + 5 : thousands - endsWith + 9;
      sellingPrice = Math.max(Math.ceil(rawSelling / 1000) * 1000, adjusted * 1000);
      if (sellingPrice - rawSelling > 4000) {
        sellingPrice = Math.ceil(rawSelling / 1000) * 1000;
      }
    } else {
      sellingPrice = Math.ceil(rawSelling / 500) * 500;
    }
  }
  if (sellingPrice <= cost) sellingPrice = cost + 5000;

  const fee = Math.round(sellingPrice * 0.007);
  const netProfit = sellingPrice - cost - fee;
  const marginPct = sellingPrice > 0 ? Math.round((netProfit / sellingPrice) * 100) : 0;
  const compareAtPrice = addCompareAtPrice ? Math.ceil((sellingPrice * 1.28) / 1000) * 1000 : null;
  return { sellingPrice, compareAtPrice, fee, netProfit, marginPct };
}

export function SupplierWorkspace({
  initialConfigured,
  initialBaseUrl,
  initialBalance,
  initialProducts,
  initialImportedIds,
  initialError,
  categories,
}: {
  initialConfigured: boolean;
  initialBaseUrl: string;
  initialBalance: SupplierBalance | null;
  initialProducts: SupplierProduct[];
  initialImportedIds: string[];
  initialError?: string;
  categories: Category[];
}) {
  const [configured, setConfigured] = useState(initialConfigured);
  const [baseUrl, setBaseUrl] = useState(initialBaseUrl);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [balance, setBalance] = useState<SupplierBalance | null>(initialBalance);
  const [products, setProducts] = useState<SupplierProduct[]>(initialProducts);
  const [importedIds, setImportedIds] = useState<Set<string>>(() => new Set(initialImportedIds));
  const [error, setError] = useState(initialError ?? "");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [onlyInStock, setOnlyInStock] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [customPrices, setCustomPrices] = useState<Record<string, number>>({});

  // Profit Strategy Controls
  const [strategy, setStrategy] = useState<PricingStrategy>("smart_tier");
  const [markupPercent, setMarkupPercent] = useState(35);
  const [fixedProfit, setFixedProfit] = useState(10000);
  const [rounding, setRounding] = useState<RoundingMode>("nice_900");
  const [addCompareAt, setAddCompareAt] = useState(true);
  const [targetCategoryId, setTargetCategoryId] = useState(categories[0]?.id ?? "");
  const [badgeText, setBadgeText] = useState("Instan");

  const [isPending, startTransition] = useTransition();

  function flash(msg: string) {
    setNotice(msg);
    window.setTimeout(() => setNotice(""), 3500);
  }

  function refreshCatalog(queryText?: string) {
    startTransition(async () => {
      setError("");
      const data = await loadSupplierCatalogAction(queryText ?? search);
      setConfigured(data.configured);
      setBaseUrl(data.baseUrl);
      setBalance(data.balance);
      setProducts(data.products);
      setImportedIds(new Set(data.importedSupplierIds));
      if (data.error) setError(data.error);
      else flash(`Katalog supplier berhasil disinkronkan (${data.products.length} produk).`);
    });
  }

  function handleSaveKey(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const fd = new FormData();
      fd.set("supplier_api_key", apiKeyInput);
      fd.set("supplier_base_url", baseUrl);
      await saveSupplierConfigAction(fd);
      setApiKeyInput("");
      const data = await loadSupplierCatalogAction("");
      setConfigured(data.configured);
      setBalance(data.balance);
      setProducts(data.products);
      setImportedIds(new Set(data.importedSupplierIds));
      if (data.error) setError(data.error);
      else {
        setError("");
        flash(`Terhubung ke PRS Digital API! Ditemukan ${data.products.length} produk.`);
      }
    });
  }

  const enriched = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        if (onlyInStock && p.availability !== "in_stock") return false;
        if (q && !p.name.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q)) return false;
        return true;
      })
      .map((p) => {
        const calc = computeClientPricing(
          p.price_idr,
          strategy,
          markupPercent,
          fixedProfit,
          rounding,
          addCompareAt,
        );
        const override = customPrices[p.id];
        const sellingPrice = override != null && override > 0 ? override : calc.sellingPrice;
        const fee = Math.round(sellingPrice * 0.007);
        const netProfit = sellingPrice - p.price_idr - fee;
        const marginPct = sellingPrice > 0 ? Math.round((netProfit / sellingPrice) * 100) : 0;
        const compareAtPrice = addCompareAt ? Math.ceil((sellingPrice * 1.28) / 1000) * 1000 : null;
        return {
          ...p,
          sellingPrice,
          compareAtPrice,
          fee,
          netProfit,
          marginPct,
          alreadyImported: importedIds.has(p.id),
        };
      });
  }, [products, onlyInStock, search, strategy, markupPercent, fixedProfit, rounding, addCompareAt, customPrices, importedIds]);

  const selectedItems = useMemo(
    () => enriched.filter((p) => selectedIds.includes(p.id)),
    [enriched, selectedIds],
  );

  const avgMargin = useMemo(() => {
    const pool = selectedItems.length ? selectedItems : enriched;
    if (!pool.length) return 0;
    return Math.round(pool.reduce((s, p) => s + p.marginPct, 0) / pool.length);
  }, [selectedItems, enriched]);

  const projectedProfitSelected = useMemo(
    () => selectedItems.reduce((s, p) => s + Math.max(0, p.netProfit), 0),
    [selectedItems],
  );

  function toggleSelect(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function selectAllVisible() {
    if (selectedIds.length === enriched.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(enriched.map((p) => p.id));
    }
  }

  function importList(list: typeof enriched) {
    if (!list.length) return;
    startTransition(async () => {
      const res = await importSupplierProductsAction({
        categoryId: targetCategoryId || null,
        badge: badgeText,
        items: list.map((p) => ({
          supplierId: p.id,
          name: p.name,
          description: p.description,
          costPrice: p.price_idr,
          sellingPrice: p.sellingPrice,
          compareAtPrice: p.compareAtPrice,
          stock: p.stock,
          imageUrl: p.image_url,
          requiresEmail: p.requires_email,
        })),
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setImportedIds((prev) => {
        const next = new Set(prev);
        for (const p of list) next.add(p.id);
        return next;
      });
      setSelectedIds([]);
      flash(`Sukses! ${res.created} produk baru ditambahkan & ${res.updated} produk diperbarui langsung ke katalog web.`);
    });
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#18181B] sm:text-[28px]">
            Supplier PRS Digital &amp; Profit Engine
          </h1>
          <p className="mt-1 text-sm text-[#71717A]">
            Ambil katalog barang real-time dari <code className="font-mono text-[#1B2CC1]">{baseUrl}</code>, atur
            strategi margin untung otomatis, lalu import 1-klik langsung ke katalog web.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {balance && (
            <div className="inline-flex items-center gap-2 rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-4 py-2 text-xs font-extrabold text-[#15803D] tabular-nums">
              <Wallet size={14} />
              <span>Saldo Supplier: {formatRupiah(balance.balance_idr)}</span>
              {balance.balance_usdt != null && (
                <span className="text-[11px] font-semibold text-[#16A34A]">
                  (${balance.balance_usdt.toFixed(2)})
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={isPending}
            onClick={() => refreshCatalog()}
            className="pressable inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E8EBF1] bg-white px-4 text-xs font-bold text-[#18181B] hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1]"
          >
            <RefreshCw size={14} className={isPending ? "animate-spin" : ""} />
            <span>Sync Katalog Supplier</span>
          </button>
        </div>
      </div>

      {/* API Key Connection Bar */}
      <form
        onSubmit={handleSaveKey}
        className="grid gap-3 rounded-[22px] border border-[#E8EBF1] bg-white p-4 shadow-[0_4px_16px_rgba(15,23,42,0.04)] md:grid-cols-[1fr_1fr_auto]"
      >
        <label className="grid gap-1 text-[11px] font-bold text-[#3F3F46]">
          <span className="inline-flex items-center gap-1.5">
            <KeyRound size={12} className="text-[#1B2CC1]" />
            <span>X-API-Key Supplier ({configured ? "Terhubung ✓" : "Belum Diatur"})</span>
          </span>
          <input
            type="password"
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            placeholder={configured ? "•••••••••••• (isi jika ingin ganti API Key)" : "sk_live_... dari Bot Telegram PRS Digital"}
            className="input h-10 bg-[#F7F8FB] font-mono text-xs"
          />
        </label>
        <label className="grid gap-1 text-[11px] font-bold text-[#3F3F46]">
          <span>Base URL Supplier</span>
          <input
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            className="input h-10 bg-[#F7F8FB] font-mono text-xs"
          />
        </label>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={isPending || (!apiKeyInput.trim() && !baseUrl.trim())}
            className="pressable h-10 w-full rounded-xl bg-[#18181B] px-5 text-xs font-bold text-white hover:bg-[#27272A] disabled:opacity-50 md:w-auto"
          >
            Simpan &amp; Hubungkan
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-bold text-[#B91C1C]">
          {error}
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#BBF7D0] bg-[#ECFDF5] px-4 py-3 text-xs font-bold text-[#15803D]">
          <Check size={15} />
          <span>{notice}</span>
        </div>
      )}

      {/* Profit Margin & Smart Pricing Strategy Panel */}
      <div className="rounded-[22px] border border-[#D2DBFA] bg-gradient-to-br from-[#EEF1FD]/75 via-white to-white p-5 shadow-[0_4px_16px_rgba(27,44,193,0.06)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1B2CC1] text-white">
              <Calculator size={17} />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#18181B]">Strategi Profit &amp; Markup Otomatis</h2>
              <p className="text-xs text-[#71717A]">
                Hitung harga jual otomatis agar setiap penjualan aman dari potongan biaya QRIS (~0.7%) dan menghasilkan
                untung bersih optimal.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-3 py-1 font-extrabold text-[#15803D] tabular-nums">
              <TrendingUp size={13} />
              Rata-rata Margin: {avgMargin}%
            </span>
            {selectedItems.length > 0 && (
              <span className="rounded-full bg-[#1B2CC1] px-3 py-1 font-extrabold text-white tabular-nums">
                Est. Profit ({selectedItems.length} item): +{formatRupiah(projectedProfitSelected)}
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="grid gap-1 text-[11px] font-bold text-[#3F3F46]">
            <span>Strategi Markup</span>
            <select
              value={strategy}
              onChange={(e) => setStrategy(e.target.value as PricingStrategy)}
              className="input h-10 bg-white text-xs"
            >
              <option value="smart_tier">Auto Untung (Smart Tier)</option>
              <option value="percent">Markup Persentase (%)</option>
              <option value="fixed">Profit Tetap (Rp)</option>
            </select>
          </label>

          {strategy === "percent" ? (
            <label className="grid gap-1 text-[11px] font-bold text-[#3F3F46]">
              <span>Persentase Markup (%)</span>
              <input
                type="number"
                min={5}
                max={300}
                value={markupPercent}
                onChange={(e) => setMarkupPercent(Number(e.target.value) || 0)}
                className="input h-10 bg-white font-mono text-xs"
              />
            </label>
          ) : strategy === "fixed" ? (
            <label className="grid gap-1 text-[11px] font-bold text-[#3F3F46]">
              <span>Target Profit / pcs (Rp)</span>
              <input
                type="number"
                min={1000}
                step={1000}
                value={fixedProfit}
                onChange={(e) => setFixedProfit(Number(e.target.value) || 0)}
                className="input h-10 bg-white font-mono text-xs"
              />
            </label>
          ) : (
            <div className="flex flex-col justify-center rounded-xl border border-[#D2DBFA] bg-[#EEF1FD]/60 px-3 py-2 text-[10px] leading-4 text-[#1B2CC1]">
              <p className="font-extrabold">Aturan Smart Tier:</p>
              <p>&lt;15rb: +6rb/50% · 15–50rb: +35% · &gt;50rb: +25%</p>
            </div>
          )}

          <label className="grid gap-1 text-[11px] font-bold text-[#3F3F46]">
            <span>Pembulatan Harga</span>
            <select
              value={rounding}
              onChange={(e) => setRounding(e.target.value as RoundingMode)}
              className="input h-10 bg-white text-xs"
            >
              <option value="nice_900">Psikologis (x5.000 / x9.000)</option>
              <option value="round_1000">Kelipatan Rp 1.000</option>
              <option value="exact">Tanpa Pembulatan</option>
            </select>
          </label>

          <label className="grid gap-1 text-[11px] font-bold text-[#3F3F46]">
            <span>Kategori Tujuan di Web</span>
            <select
              value={targetCategoryId}
              onChange={(e) => setTargetCategoryId(e.target.value)}
              className="input h-10 bg-white text-xs"
            >
              <option value="">Otomatis (Produk Digital)</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1 text-[11px] font-bold text-[#3F3F46]">
            <span>Badge &amp; Harga Coret</span>
            <div className="flex items-center gap-2">
              <input
                value={badgeText}
                onChange={(e) => setBadgeText(e.target.value)}
                placeholder="Instan"
                className="input h-10 bg-white text-xs"
              />
              <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[11px] font-bold text-[#18181B]">
                <input
                  type="checkbox"
                  checked={addCompareAt}
                  onChange={(e) => setAddCompareAt(e.target.checked)}
                  className="h-4 w-4 accent-[#1B2CC1]"
                />
                <span>Coret</span>
              </label>
            </div>
          </label>
        </div>
      </div>

      {/* Supplier Catalog Table */}
      <div className="rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative min-w-[240px] flex-1">
              <Search size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A1A1AA]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari produk supplier (misal: Canva, ChatGPT, Netflix, CapCut)..."
                className="h-10 w-full rounded-full border border-[#E8EBF1] bg-[#F7F8FB] pl-10 pr-4 text-xs outline-none focus:border-[#1B2CC1] focus:bg-white"
              />
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E8EBF1] bg-[#F7F8FB] px-3.5 py-2 text-xs font-bold text-[#3F3F46]">
              <input
                type="checkbox"
                checked={onlyInStock}
                onChange={(e) => setOnlyInStock(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#1B2CC1]"
              />
              <span>Hanya Stok Ready ({products.filter((p) => p.availability === "in_stock").length})</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={selectAllVisible}
              disabled={!enriched.length}
              className="pressable h-10 rounded-full border border-[#E8EBF1] bg-white px-4 text-xs font-bold text-[#3F3F46] hover:border-[#1B2CC1]/40"
            >
              {selectedIds.length === enriched.length && enriched.length > 0 ? "Batal Pilih" : `Pilih Semua (${enriched.length})`}
            </button>
            <button
              type="button"
              disabled={isPending || selectedItems.length === 0}
              onClick={() => importList(selectedItems)}
              className="pressable inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1B2CC1] px-5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(27,44,193,0.24)] hover:bg-[#142094] disabled:opacity-50"
            >
              <DownloadCloud size={15} />
              <span>Import {selectedItems.length} Produk ke Web</span>
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <div className="min-w-[820px] space-y-2">
            <div className="grid grid-cols-[34px_1fr_92px_108px_124px_120px_116px] items-center gap-3 rounded-xl bg-[#F7F8FB] px-3.5 py-2.5 text-[11px] font-bold text-[#71717A]">
              <span />
              <span>Produk Supplier</span>
              <span>Stok</span>
              <span>Modal API</span>
              <span>Harga Jual Web</span>
              <span>Profit Bersih</span>
              <span>Aksi</span>
            </div>

            {enriched.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#E8EBF1] py-14 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF1FD] text-[#1B2CC1]">
                  <Boxes size={22} />
                </div>
                <p className="mt-3 text-sm font-extrabold text-[#18181B]">
                  {configured ? "Tidak ada produk yang cocok dengan filter" : "Hubungkan API Key Supplier PRS Digital"}
                </p>
                <p className="mt-1 max-w-md text-xs leading-5 text-[#71717A]">
                  {configured
                    ? "Coba ubah kata kunci pencarian atau matikan filter Hanya Stok Ready."
                    : "Masukkan X-API-Key dari bot Telegram PRS Digital di kolom atas untuk menarik katalog produk, harga modal real-time, dan saldo deposit."}
                </p>
              </div>
            ) : (
              enriched.map((item) => {
                const checked = selectedIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`grid grid-cols-[34px_1fr_92px_108px_124px_120px_116px] items-center gap-3 rounded-[14px] border px-3.5 py-3 text-xs transition-colors ${
                      checked ? "border-[#D2DBFA] bg-[#EEF1FD]/65" : "border-[#E8EBF1] bg-white hover:bg-[#FAFBFD]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSelect(item.id)}
                      aria-label={`Pilih ${item.name}`}
                      className={`flex h-5 w-5 items-center justify-center rounded border ${
                        checked ? "border-[#1B2CC1] bg-[#1B2CC1] text-white" : "border-[#CBD5E1] bg-white"
                      }`}
                    >
                      {checked && <Check size={12} strokeWidth={3} />}
                    </button>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate font-bold text-[#18181B]">{item.name}</p>
                        {item.alreadyImported && (
                          <span className="shrink-0 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[9px] font-bold text-[#15803D]">
                            Di Web
                          </span>
                        )}
                        {item.requires_email && (
                          <span className="shrink-0 rounded-full bg-[#FFFBEB] px-2 py-0.5 text-[9px] font-bold text-[#B45309]">
                            Butuh Email
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[10px] text-[#71717A]">{item.description}</p>
                    </div>

                    <span>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold tabular-nums ${
                          item.availability === "in_stock"
                            ? "bg-[#ECFDF5] text-[#15803D]"
                            : "bg-[#FEF2F2] text-[#B91C1C]"
                        }`}
                      >
                        {item.availability === "in_stock" ? `Ready (${item.stock})` : "Habis"}
                      </span>
                    </span>

                    <span className="font-mono font-bold text-[#3F3F46] tabular-nums">
                      {formatRupiah(item.price_idr)}
                    </span>

                    <div>
                      <input
                        type="number"
                        value={item.sellingPrice}
                        onChange={(e) =>
                          setCustomPrices((prev) => ({
                            ...prev,
                            [item.id]: Number(e.target.value) || 0,
                          }))
                        }
                        className="h-8 w-28 rounded-lg border border-[#D7DCE6] bg-[#F8F9FC] px-2 font-mono text-xs font-extrabold text-[#1B2CC1] outline-none focus:border-[#1B2CC1] focus:bg-white"
                      />
                      {item.compareAtPrice && (
                        <p className="mt-0.5 text-[10px] text-[#94A3B8] line-through tabular-nums">
                          {formatRupiah(item.compareAtPrice)}
                        </p>
                      )}
                    </div>

                    <div>
                      <p
                        className={`font-extrabold tabular-nums ${
                          item.netProfit > 0 ? "text-[#16A34A]" : "text-[#DC2626]"
                        }`}
                      >
                        +{formatRupiah(item.netProfit)}
                      </p>
                      <p className="text-[10px] font-semibold text-[#71717A] tabular-nums">
                        Margin {item.marginPct}%
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => importList([item])}
                      className="pressable inline-flex h-8 items-center justify-center gap-1 rounded-full bg-[#1B2CC1] px-3 text-[11px] font-bold text-white hover:bg-[#142094] disabled:opacity-50"
                    >
                      <Sparkles size={11} />
                      <span>{item.alreadyImported ? "Update" : "Tambah"}</span>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
