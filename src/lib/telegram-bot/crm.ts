import { revalidatePath } from "next/cache";
import { isUuid, query, queryOne } from "@/lib/db";
import { formatRupiah } from "@/lib/format";
import {
  BACK_TO_MENU,
  CANCEL_HINT,
  PAGE_SIZE,
  clearState,
  esc,
  isClearValue,
  pager,
  setState,
  shortDate,
  show,
  truncate,
  type BotContext,
  type InlineKeyboard,
} from "@/lib/telegram-bot/core";

type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  city: string | null;
  segment: string;
  notes: string | null;
  tags: string[];
  total_orders: number;
  total_spent: number;
  last_order_at: string | null;
};

const SEGMENTS = ["vip", "repeat", "leads", "followup"] as const;
const SEGMENT_LABEL: Record<string, string> = { vip: "VIP", repeat: "Repeat", leads: "Leads", followup: "Follow-up" };

const FIELDS = {
  name: { label: "Nama", column: "name", nullable: false, max: 120 },
  phone: { label: "No. HP", column: "phone", nullable: false, max: 30 },
  email: { label: "Email", column: "email", nullable: true, max: 160 },
  city: { label: "Kota", column: "city", nullable: true, max: 80 },
  notes: { label: "Catatan", column: "notes", nullable: true, max: 2000 },
} as const;
type FieldKey = keyof typeof FIELDS;

function revalidateCrm() {
  revalidatePath("/admin/crm");
  revalidatePath("/admin");
}

function customerButton(c: Pick<Customer, "id" | "name" | "total_orders" | "total_spent">) {
  return [
    {
      text: `${truncate(c.name, 20)} · ${c.total_orders} order · ${formatRupiah(Number(c.total_spent))}`,
      callback_data: `c:v:${c.id}`,
    },
  ];
}

export async function listCustomers(ctx: BotContext, page = 0) {
  const rows = await query<Customer>(
    `select id, name, total_orders, total_spent from crm_customers
     order by coalesce(last_order_at, created_at) desc limit $1 offset $2`,
    [PAGE_SIZE + 1, page * PAGE_SIZE],
  );
  const hasNext = rows.length > PAGE_SIZE;
  const keyboard: InlineKeyboard = [
    [
      { text: "🔎 Cari", callback_data: "c:s" },
      { text: "➕ Pelanggan", callback_data: "c:new" },
    ],
    ...rows.slice(0, PAGE_SIZE).map(customerButton),
  ];
  const nav = pager("c:l", page, hasNext);
  if (nav.length) keyboard.push(nav);
  keyboard.push([BACK_TO_MENU]);
  await show(ctx, `👥 <b>Pelanggan CRM</b>${rows.length ? "" : "\n\nBelum ada pelanggan."}`, keyboard);
}

export async function viewCustomer(ctx: BotContext, id: string, note?: string) {
  if (!isUuid(id)) return;
  const c = await queryOne<Customer>(`select * from crm_customers where id = $1`, [id]);
  if (!c) return show(ctx, "Pelanggan tidak ditemukan.", [[{ text: "👥 CRM", callback_data: "c:l:0" }]]);
  const orders = await query<{ id: string; order_number: string; total: number; payment_status: string }>(
    `select id, order_number, total, payment_status from orders where customer_phone = $1 order by created_at desc limit 5`,
    [c.phone],
  );

  const text = [
    note ? `${note}\n` : "",
    `👤 <b>${esc(c.name)}</b> · ${esc(SEGMENT_LABEL[c.segment] ?? c.segment)}`,
    `📱 <code>${esc(c.phone)}</code>`,
    c.email ? `✉️ ${esc(c.email)}` : "",
    c.city ? `📍 ${esc(c.city)}` : "",
    `🧾 ${c.total_orders} order · ${esc(formatRupiah(Number(c.total_spent)))} · terakhir ${esc(shortDate(c.last_order_at))}`,
    c.tags?.length ? `🏷 ${esc(c.tags.join(", "))}` : "",
    c.notes ? `\n📝 ${esc(truncate(c.notes, 800))}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const edit = (key: FieldKey) => ({ text: `✏️ ${FIELDS[key].label}`, callback_data: `c:e:${key}:${c.id}` });
  await show(ctx, text, [
    SEGMENTS.map((s) => ({ text: s === c.segment ? `• ${SEGMENT_LABEL[s]}` : SEGMENT_LABEL[s], callback_data: `c:seg:${c.id}:${s}` })),
    [edit("notes"), edit("name"), edit("phone")],
    [edit("email"), edit("city")],
    ...orders.map((o) => [
      {
        text: `${o.payment_status === "paid" ? "✅" : "⏳"} ${o.order_number} · ${formatRupiah(Number(o.total))}`,
        callback_data: `o:v:${o.id}`,
      },
    ]),
    [
      { text: "🗑 Hapus", callback_data: `c:del:${c.id}` },
      { text: "⬅️ CRM", callback_data: "c:l:0" },
      BACK_TO_MENU,
    ],
  ]);
}

export async function startSearch(ctx: BotContext) {
  await setState(ctx.chatId, "crm_search");
  await show(ctx, `🔎 Kirim nama, nomor HP, atau email pelanggan.\n\n${CANCEL_HINT}`, [
    [{ text: "⬅️ Batal", callback_data: "c:l:0" }],
  ]);
}

export async function handleSearchText(ctx: BotContext, text: string) {
  const q = text.trim().slice(0, 80);
  if (q.length < 2) return show(ctx, "Kata kunci minimal 2 karakter.");
  await clearState(ctx.chatId);
  const like = `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
  const rows = await query<Customer>(
    `select id, name, total_orders, total_spent from crm_customers
     where name ilike $1 or phone ilike $1 or coalesce(email, '') ilike $1
     order by coalesce(last_order_at, created_at) desc limit 10`,
    [like],
  );
  await show(ctx, `🔎 Hasil untuk <b>${esc(q)}</b>: ${rows.length} pelanggan`, [
    ...rows.map(customerButton),
    [{ text: "🔎 Cari lagi", callback_data: "c:s" }, { text: "⬅️ CRM", callback_data: "c:l:0" }],
  ]);
}

export async function startEdit(ctx: BotContext, field: string, id: string) {
  if (!(field in FIELDS) || !isUuid(id)) return;
  const f = FIELDS[field as FieldKey];
  await setState(ctx.chatId, "crm_edit", { id, field });
  await show(
    ctx,
    `✏️ <b>${f.label}</b>\n\nKirim nilai baru${f.nullable ? ", atau <code>-</code> untuk mengosongkan" : ""}.\n\n${CANCEL_HINT}`,
    [[{ text: "⬅️ Batal", callback_data: `c:v:${id}` }]],
  );
}

export async function handleEditText(ctx: BotContext, data: Record<string, unknown>, text: string) {
  const id = String(data.id ?? "");
  const field = String(data.field ?? "") as FieldKey;
  const f = FIELDS[field];
  if (!f || !isUuid(id)) return clearState(ctx.chatId);
  const value = text.trim();
  let next: string | null = value;
  if (f.nullable && isClearValue(value)) next = null;
  else if (!value || value.length > f.max) return show(ctx, `❌ ${f.label} harus 1–${f.max} karakter.`);
  if (field === "phone" && next && !/^[+\d][\d\s-]{6,}$/.test(next)) return show(ctx, "❌ Nomor HP tidak valid.");
  if (field === "email" && next && !/^\S+@\S+\.\S+$/.test(next)) return show(ctx, "❌ Email tidak valid.");

  await query(`update crm_customers set ${f.column} = $1, updated_at = now() where id = $2`, [next, id]);
  revalidateCrm();
  await clearState(ctx.chatId);
  await viewCustomer(ctx, id, `✅ ${f.label} diperbarui.`);
}

// ---- Create: name → phone ----

export async function startCreate(ctx: BotContext) {
  await setState(ctx.chatId, "crm_new", { step: "name" });
  await show(ctx, `➕ <b>Pelanggan baru</b> (1/2)\n\nKirim <b>nama</b> pelanggan.\n\n${CANCEL_HINT}`, [
    [{ text: "⬅️ Batal", callback_data: "c:l:0" }],
  ]);
}

export async function handleCreateText(ctx: BotContext, data: Record<string, unknown>, text: string) {
  const value = text.trim();
  if (data.step === "name") {
    if (value.length < 2 || value.length > 120) return show(ctx, "❌ Nama harus 2–120 karakter.");
    await setState(ctx.chatId, "crm_new", { step: "phone", name: value });
    return show(ctx, "➕ <b>Pelanggan baru</b> (2/2)\n\nKirim <b>nomor HP</b>.");
  }
  if (!/^[+\d][\d\s-]{6,29}$/.test(value)) return show(ctx, "❌ Nomor HP tidak valid.");
  const existing = await queryOne<{ id: string }>(`select id from crm_customers where phone = $1 limit 1`, [value]);
  await clearState(ctx.chatId);
  if (existing) return viewCustomer(ctx, existing.id, "ℹ️ Nomor ini sudah ada di CRM.");
  const row = await queryOne<{ id: string }>(
    `insert into crm_customers (name, phone, segment, tags) values ($1, $2, 'leads', '{}') returning id`,
    [String(data.name), value],
  );
  revalidateCrm();
  if (row) await viewCustomer(ctx, row.id, "✅ Pelanggan ditambahkan.");
}

export async function handleCrmCallback(ctx: BotContext, parts: string[]) {
  const [, action, a, b] = parts;
  switch (action) {
    case "l":
      await clearState(ctx.chatId);
      return listCustomers(ctx, Number(a) || 0);
    case "v":
      await clearState(ctx.chatId);
      return viewCustomer(ctx, a);
    case "s":
      return startSearch(ctx);
    case "new":
      return startCreate(ctx);
    case "e":
      return startEdit(ctx, a, b);
    case "seg":
      if (!(SEGMENTS as readonly string[]).includes(b) || !isUuid(a)) return;
      await query(`update crm_customers set segment = $1, updated_at = now() where id = $2`, [b, a]);
      revalidateCrm();
      return viewCustomer(ctx, a, `✅ Segmen diubah ke ${SEGMENT_LABEL[b]}.`);
    case "del":
      return show(ctx, "🗑 Hapus pelanggan ini dari CRM? Pesanannya tidak ikut terhapus.", [
        [
          { text: "Ya, hapus", callback_data: `c:dely:${a}` },
          { text: "Batal", callback_data: `c:v:${a}` },
        ],
      ]);
    case "dely":
      if (isUuid(a)) await query(`delete from crm_customers where id = $1`, [a]);
      revalidateCrm();
      return show(ctx, "🗑 Pelanggan dihapus dari CRM.", [[{ text: "👥 CRM", callback_data: "c:l:0" }, BACK_TO_MENU]]);
  }
}
