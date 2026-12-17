import { revalidatePath } from "next/cache";
import { isUuid, query, queryOne } from "@/lib/db";
import { formatRupiah } from "@/lib/format";
import { imageFileToDataUrl } from "@/lib/image";
import { slugify } from "@/lib/slug";
import { telegramApi } from "@/lib/telegram";
import {
  BACK_TO_MENU,
  CANCEL_HINT,
  PAGE_SIZE,
  clearState,
  esc,
  isClearValue,
  pager,
  parseRupiah,
  setState,
  show,
  truncate,
  type BotContext,
  type InlineKeyboard,
} from "@/lib/telegram-bot/core";

type ProductRow = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  compare_at_price: number | null;
  cost_price: number | null;
  stock: number;
  badge: string | null;
  is_active: boolean;
  image_url: string | null;
  category_name: string | null;
};

/** Editable fields: key used in callback data → label, prompt and how to apply the admin's reply. */
const FIELDS = {
  name: { label: "Nama", prompt: "Kirim nama produk baru (2–120 karakter)." },
  price: { label: "Harga", prompt: "Kirim harga jual baru, contoh <code>45000</code> atau <code>45rb</code>." },
  cmp: { label: "Harga coret", prompt: "Kirim harga coret, atau <code>-</code> untuk menghapusnya." },
  cost: { label: "Modal", prompt: "Kirim harga modal, atau <code>-</code> untuk mengosongkan." },
  stock: { label: "Stok", prompt: "Kirim jumlah stok, contoh <code>25</code>." },
  desc: { label: "Deskripsi", prompt: "Kirim deskripsi produk baru (maks 5.000 karakter)." },
  badge: { label: "Label", prompt: "Kirim label kartu produk (maks 30 karakter), atau <code>-</code> untuk menghapus." },
  img: { label: "Gambar", prompt: "Kirim <b>foto</b> produk (bukan file), maks 5 MB." },
} as const;
type FieldKey = keyof typeof FIELDS;

function revalidateProduct(slug?: string) {
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  if (slug) revalidatePath(`/products/${slug}`);
}

async function getProduct(id: string) {
  if (!isUuid(id)) return null;
  return queryOne<ProductRow>(
    `select p.id, p.name, p.slug, p.description, p.price, p.compare_at_price, p.cost_price, p.stock,
            p.badge, p.is_active, p.image_url, c.name as category_name
     from products p left join categories c on c.id = p.category_id
     where p.id = $1`,
    [id],
  );
}

export async function listProducts(ctx: BotContext, page = 0) {
  const rows = await query<{ id: string; name: string; price: number; stock: number; is_active: boolean }>(
    `select id, name, price, stock, is_active from products order by created_at desc limit $1 offset $2`,
    [PAGE_SIZE + 1, page * PAGE_SIZE],
  );
  const hasNext = rows.length > PAGE_SIZE;
  const keyboard: InlineKeyboard = [
    [{ text: "➕ Produk baru", callback_data: "p:new" }],
    ...rows.slice(0, PAGE_SIZE).map((p) => [
      {
        text: `${p.is_active ? "🟢" : "⏸"} ${truncate(p.name, 26)} · ${formatRupiah(Number(p.price))} · stok ${p.stock}`,
        callback_data: `p:v:${p.id}`,
      },
    ]),
  ];
  const nav = pager("p:l", page, hasNext);
  if (nav.length) keyboard.push(nav);
  keyboard.push([BACK_TO_MENU]);
  await show(ctx, `🛍 <b>Produk</b>${rows.length ? "" : "\n\nBelum ada produk."}`, keyboard);
}

export async function viewProduct(ctx: BotContext, id: string, note?: string) {
  const p = await getProduct(id);
  if (!p) return show(ctx, "Produk tidak ditemukan.", [[{ text: "🛍 Produk", callback_data: "p:l:0" }]]);
  const margin = p.cost_price != null ? Number(p.price) - Number(p.cost_price) : null;
  const text = [
    note ? `${note}\n` : "",
    `🛍 <b>${esc(p.name)}</b> ${p.is_active ? "🟢 aktif" : "⏸ nonaktif"}`,
    `Harga: <b>${esc(formatRupiah(Number(p.price)))}</b>${p.compare_at_price ? ` <s>${esc(formatRupiah(Number(p.compare_at_price)))}</s>` : ""}`,
    `Modal: ${p.cost_price != null ? esc(formatRupiah(Number(p.cost_price))) : "-"}${margin != null ? ` · Untung ${esc(formatRupiah(margin))}` : ""}`,
    `Stok: ${p.stock} · Kategori: ${esc(p.category_name ?? "-")} · Label: ${esc(p.badge ?? "-")}`,
    `Gambar: ${p.image_url ? "ada" : "belum ada"}`,
    "",
    esc(truncate(p.description || "-", 600)),
  ]
    .filter((l, i) => l !== "" || i > 0)
    .join("\n")
    .trim();

  const edit = (key: FieldKey) => ({ text: `✏️ ${FIELDS[key].label}`, callback_data: `p:e:${key}:${p.id}` });
  await show(ctx, text, [
    [edit("price"), edit("cmp"), edit("stock")],
    [edit("name"), edit("desc"), edit("cost")],
    [edit("badge"), edit("img")],
    [
      { text: p.is_active ? "⏸ Nonaktifkan" : "▶️ Aktifkan", callback_data: `p:t:${p.id}` },
      { text: "🗑 Hapus", callback_data: `p:del:${p.id}` },
    ],
    [{ text: "⬅️ Produk", callback_data: "p:l:0" }, BACK_TO_MENU],
  ]);
}

export async function startEdit(ctx: BotContext, field: string, id: string) {
  if (!(field in FIELDS)) return;
  const p = await getProduct(id);
  if (!p) return show(ctx, "Produk tidak ditemukan.", [[BACK_TO_MENU]]);
  await setState(ctx.chatId, "product_edit", { id, field });
  await show(ctx, `✏️ <b>${FIELDS[field as FieldKey].label}</b> · ${esc(p.name)}\n\n${FIELDS[field as FieldKey].prompt}\n\n${CANCEL_HINT}`, [
    [{ text: "⬅️ Batal", callback_data: `p:v:${id}` }],
  ]);
}

/** Applies the admin's reply to the field being edited. Returns an error message to show, or null on success. */
async function applyEdit(id: string, field: FieldKey, text: string): Promise<string | null> {
  const value = text.trim();
  const update = async (column: string, v: unknown) => {
    const row = await queryOne<{ slug: string }>(`update products set ${column} = $1 where id = $2 returning slug`, [v, id]);
    revalidateProduct(row?.slug);
    return row ? null : "Produk tidak ditemukan.";
  };
  switch (field) {
    case "name":
      if (value.length < 2 || value.length > 120) return "Nama harus 2–120 karakter.";
      return update("name", value);
    case "desc":
      if (!value || value.length > 5000) return "Deskripsi harus 1–5.000 karakter.";
      return update("description", value);
    case "badge":
      if (isClearValue(value)) return update("badge", null);
      if (value.length > 30) return "Label maksimal 30 karakter.";
      return update("badge", value);
    case "stock": {
      const n = Number(value.replace(/[.,\s]/g, ""));
      if (!Number.isInteger(n) || n < 0 || n > 1_000_000) return "Stok harus angka bulat 0–1.000.000.";
      return update("stock", n);
    }
    case "price": {
      const n = parseRupiah(value);
      if (n == null || n <= 0) return "Harga tidak valid. Contoh: 45000 atau 45rb.";
      return update("price", n);
    }
    case "cmp":
    case "cost": {
      if (isClearValue(value)) return update(field === "cmp" ? "compare_at_price" : "cost_price", null);
      const n = parseRupiah(value);
      if (n == null || n < 0) return "Harga tidak valid. Contoh: 45000, 45rb, atau - untuk mengosongkan.";
      return update(field === "cmp" ? "compare_at_price" : "cost_price", n);
    }
    case "img":
      return "Kirim gambar sebagai foto, bukan teks.";
  }
}

export async function handleProductEditText(ctx: BotContext, data: Record<string, unknown>, text: string) {
  const id = String(data.id ?? "");
  const field = String(data.field ?? "") as FieldKey;
  if (!(field in FIELDS)) return clearState(ctx.chatId);
  const error = await applyEdit(id, field, text);
  if (error) return show(ctx, `❌ ${esc(error)}\n\n${CANCEL_HINT}`);
  await clearState(ctx.chatId);
  await viewProduct(ctx, id, `✅ ${FIELDS[field].label} diperbarui.`);
}

/** Saves the largest size of a photo the admin sent as the product image. */
export async function handleProductPhoto(ctx: BotContext, data: Record<string, unknown>, fileId: string) {
  const id = String(data.id ?? "");
  const file = await telegramApi<{ file_path?: string; file_size?: number }>(ctx.token, "getFile", { file_id: fileId });
  if (!file.ok || !file.result.file_path) return show(ctx, `❌ Gagal mengambil foto: ${esc(file.ok ? "file kosong" : file.error)}`);
  if ((file.result.file_size ?? 0) > 5 * 1024 * 1024) return show(ctx, "❌ Foto maksimal 5 MB.");

  const res = await fetch(`https://api.telegram.org/file/bot${ctx.token}/${file.result.file_path}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  }).catch(() => null);
  if (!res?.ok) return show(ctx, "❌ Gagal mengunduh foto dari Telegram.");
  const bytes = new Uint8Array(await res.arrayBuffer());

  let dataUrl: string;
  try {
    dataUrl = await imageFileToDataUrl(new File([bytes], "produk.jpg", { type: "image/jpeg" }), 5 * 1024 * 1024);
  } catch (error) {
    return show(ctx, `❌ ${esc(error instanceof Error ? error.message : "Format gambar tidak didukung.")}`);
  }
  const row = await queryOne<{ slug: string }>(`update products set image_url = $1 where id = $2 returning slug`, [dataUrl, id]);
  revalidateProduct(row?.slug);
  await clearState(ctx.chatId);
  await viewProduct(ctx, id, row ? "✅ Gambar produk diperbarui." : "❌ Produk tidak ditemukan.");
}

// ---- Create wizard: name → price → stock → category → description ----

export async function startCreate(ctx: BotContext) {
  await setState(ctx.chatId, "product_new", { step: "name" });
  await show(ctx, `➕ <b>Produk baru</b> (1/5)\n\nKirim <b>nama produk</b>.\n\n${CANCEL_HINT}`, [
    [{ text: "⬅️ Batal", callback_data: "p:l:0" }],
  ]);
}

async function uniqueSlug(name: string) {
  const base = slugify(name).slice(0, 70) || "produk";
  let slug = base;
  for (let i = 2; i < 100; i++) {
    const taken = await queryOne(`select 1 from products where slug = $1`, [slug]);
    if (!taken) return slug;
    slug = `${base}-${i}`;
  }
  return `${base}-${Date.now()}`;
}

async function askCategory(ctx: BotContext) {
  let cats = await query<{ id: string; name: string }>(`select id, name from categories order by name limit 20`);
  if (!cats.length) {
    const created = await queryOne<{ id: string; name: string }>(
      `insert into categories (name, slug, description) values ('Produk Digital', 'produk-digital', 'Produk digital')
       on conflict (slug) do update set name = excluded.name returning id, name`,
    );
    cats = created ? [created] : [];
  }
  await show(ctx, "➕ <b>Produk baru</b> (4/5)\n\nPilih <b>kategori</b>:", [
    ...cats.map((c) => [{ text: c.name, callback_data: `p:cat:${c.id}` }]),
    [{ text: "⬅️ Batal", callback_data: "p:l:0" }],
  ]);
}

export async function handleCreateText(ctx: BotContext, data: Record<string, unknown>, text: string) {
  const value = text.trim();
  switch (data.step) {
    case "name":
      if (value.length < 2 || value.length > 120) return show(ctx, "❌ Nama harus 2–120 karakter.");
      await setState(ctx.chatId, "product_new", { ...data, step: "price", name: value });
      return show(ctx, "➕ <b>Produk baru</b> (2/5)\n\nKirim <b>harga jual</b>, contoh <code>45000</code> atau <code>45rb</code>.");
    case "price": {
      const n = parseRupiah(value);
      if (n == null || n <= 0) return show(ctx, "❌ Harga tidak valid. Contoh: 45000 atau 45rb.");
      await setState(ctx.chatId, "product_new", { ...data, step: "stock", price: n });
      return show(ctx, "➕ <b>Produk baru</b> (3/5)\n\nKirim <b>jumlah stok</b>, contoh <code>10</code>.");
    }
    case "stock": {
      const n = Number(value.replace(/[.,\s]/g, ""));
      if (!Number.isInteger(n) || n < 0 || n > 1_000_000) return show(ctx, "❌ Stok harus angka bulat.");
      await setState(ctx.chatId, "product_new", { ...data, step: "category", stock: n });
      return askCategory(ctx);
    }
    case "category":
      return askCategory(ctx);
    case "desc":
      return finishCreate(ctx, data, value === "/lewati" ? "" : value);
  }
}

export async function handleCreateCategory(ctx: BotContext, data: Record<string, unknown>, categoryId: string) {
  if (data.step !== "category" || !isUuid(categoryId)) return;
  await setState(ctx.chatId, "product_new", { ...data, step: "desc", categoryId });
  await show(ctx, "➕ <b>Produk baru</b> (5/5)\n\nKirim <b>deskripsi</b> produk, atau /lewati.");
}

async function finishCreate(ctx: BotContext, data: Record<string, unknown>, description: string) {
  if (description.length > 5000) return show(ctx, "❌ Deskripsi maksimal 5.000 karakter.");
  const name = String(data.name);
  const row = await queryOne<{ id: string; slug: string }>(
    `insert into products (name, slug, category_id, product_type, description, price, stock, badge, is_active, delivery_format)
     values ($1, $2, $3, 'digital', $4, $5, $6, 'Dikirim Admin', true, 'account_credentials')
     returning id, slug`,
    [
      name,
      await uniqueSlug(name),
      String(data.categoryId),
      description || `${name}. Dikirim oleh admin setelah pembayaran dikonfirmasi.`,
      Number(data.price),
      Number(data.stock),
    ],
  );
  await clearState(ctx.chatId);
  if (!row) return show(ctx, "❌ Produk gagal dibuat.", [[BACK_TO_MENU]]);
  revalidateProduct(row.slug);
  await viewProduct(ctx, row.id, "✅ Produk dibuat dan langsung aktif di toko. Kirim foto lewat ✏️ Gambar.");
}

export async function handleProductCallback(ctx: BotContext, parts: string[]) {
  const [, action, a, b] = parts;
  switch (action) {
    case "l":
      await clearState(ctx.chatId);
      return listProducts(ctx, Number(a) || 0);
    case "v":
      await clearState(ctx.chatId);
      return viewProduct(ctx, a);
    case "e":
      return startEdit(ctx, a, b);
    case "t": {
      const row = await queryOne<{ slug: string; is_active: boolean }>(
        `update products set is_active = not is_active where id = $1 returning slug, is_active`,
        [a],
      );
      revalidateProduct(row?.slug);
      return viewProduct(ctx, a, row ? (row.is_active ? "▶️ Produk diaktifkan." : "⏸ Produk dinonaktifkan.") : undefined);
    }
    case "del":
      return show(ctx, "🗑 Hapus produk ini? Riwayat pesanan tetap tersimpan, tapi stok akun di gudang produk ini ikut terhapus.", [
        [
          { text: "Ya, hapus", callback_data: `p:dely:${a}` },
          { text: "Batal", callback_data: `p:v:${a}` },
        ],
      ]);
    case "dely": {
      const row = await queryOne<{ slug: string }>(`delete from products where id = $1 returning slug`, [a]);
      revalidateProduct(row?.slug);
      return show(ctx, row ? "🗑 Produk dihapus." : "Produk sudah tidak ada.", [
        [{ text: "🛍 Produk", callback_data: "p:l:0" }, BACK_TO_MENU],
      ]);
    }
    case "new":
      return startCreate(ctx);
  }
}
