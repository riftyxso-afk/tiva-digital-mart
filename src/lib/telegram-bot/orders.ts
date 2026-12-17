import { isUuid, query, queryOne } from "@/lib/db";
import { formatRupiah, orderStatusLabel, paymentMethodLabel, paymentStatusLabel } from "@/lib/format";
import { deleteOrders, rejectOrderPayment, saveTextDelivery, setOrderStatus } from "@/lib/order-admin";
import { markOrderPaidAndFulfill } from "@/lib/order-fulfillment";
import {
  BACK_TO_MENU,
  CANCEL_HINT,
  PAGE_SIZE,
  actorId,
  clearState,
  esc,
  pager,
  setState,
  shortDate,
  show,
  truncate,
  type BotContext,
  type InlineKeyboard,
} from "@/lib/telegram-bot/core";

type Filter = "need" | "unpaid" | "all";

const FILTER_LABEL: Record<Filter, string> = {
  need: "Perlu dikirim",
  unpaid: "Belum bayar",
  all: "Semua",
};

const FILTER_SQL: Record<Filter, string> = {
  need: `o.payment_status = 'paid' and o.order_status not in ('completed', 'cancelled')
         and not exists (select 1 from order_deliveries d where d.order_id = o.id)`,
  unpaid: `o.payment_status = 'pending' and o.order_status not in ('cancelled', 'payment_rejected')`,
  all: "true",
};

/** Statuses offered on the "Ubah status" screen, addressed by index in callback data. */
const STATUS_CHOICES = ["processing", "shipped", "completed", "cancelled", "approved"] as const;

export async function listOrders(ctx: BotContext, filter: Filter = "need", page = 0) {
  const rows = await query<{ id: string; order_number: string; total: number; payment_status: string; customer_name: string }>(
    `select o.id, o.order_number, o.total, o.payment_status, o.customer_name
     from orders o
     where ${FILTER_SQL[filter]}
     order by o.created_at desc
     limit $1 offset $2`,
    [PAGE_SIZE + 1, page * PAGE_SIZE],
  );
  const hasNext = rows.length > PAGE_SIZE;
  const items = rows.slice(0, PAGE_SIZE);

  const keyboard: InlineKeyboard = [
    (Object.keys(FILTER_LABEL) as Filter[]).map((f) => ({
      text: f === filter ? `• ${FILTER_LABEL[f]}` : FILTER_LABEL[f],
      callback_data: `o:l:${f}:0`,
    })),
    ...items.map((o) => [
      {
        text: `${o.payment_status === "paid" ? "✅" : "⏳"} ${o.order_number} · ${formatRupiah(Number(o.total))} · ${truncate(o.customer_name, 14)}`,
        callback_data: `o:v:${o.id}`,
      },
    ]),
  ];
  const nav = pager(`o:l:${filter}`, page, hasNext);
  if (nav.length) keyboard.push(nav);
  keyboard.push([BACK_TO_MENU]);

  const empty = filter === "need" ? "Tidak ada pesanan lunas yang menunggu dikirim. 🎉" : "Belum ada pesanan.";
  await show(ctx, `📦 <b>Pesanan · ${FILTER_LABEL[filter]}</b>${items.length ? "" : `\n\n${empty}`}`, keyboard);
}

export async function viewOrder(ctx: BotContext, orderId: string, note?: string) {
  if (!isUuid(orderId)) return show(ctx, "Order tidak valid.", [[BACK_TO_MENU]]);
  const order = await queryOne<{
    id: string;
    order_number: string;
    customer_name: string;
    customer_email: string | null;
    customer_phone: string | null;
    total: number;
    payment_method: string;
    payment_status: string;
    order_status: string;
    created_at: string;
    paid_at: string | null;
  }>(`select * from orders where id = $1`, [orderId]);
  if (!order) return show(ctx, "Order tidak ditemukan (mungkin sudah dihapus).", [[{ text: "📦 Pesanan", callback_data: "o:l:need:0" }]]);

  const [items, deliveries] = await Promise.all([
    query<{ product_name: string; quantity: number; price: number }>(
      `select product_name, quantity, price from order_items where order_id = $1 order by created_at`,
      [orderId],
    ),
    query<{ delivery_type: string; account_email: string | null }>(
      `select delivery_type, account_email from order_deliveries where order_id = $1 order by delivered_at`,
      [orderId],
    ),
  ]);

  const lines = [
    note ? `${note}\n` : "",
    `📦 <b>${esc(order.order_number)}</b>`,
    `Bayar: <b>${esc(paymentStatusLabel[order.payment_status] ?? order.payment_status)}</b> · Status: ${esc(orderStatusLabel[order.order_status] ?? order.order_status)}`,
    `Dibuat: ${esc(shortDate(order.created_at))}${order.paid_at ? ` · Lunas: ${esc(shortDate(order.paid_at))}` : ""}`,
    "",
    ...items.map((i) => `• ${esc(i.product_name)} × ${Number(i.quantity)} — ${esc(formatRupiah(Number(i.price) * Number(i.quantity)))}`),
    `Total: <b>${esc(formatRupiah(Number(order.total)))}</b> (${esc(paymentMethodLabel[order.payment_method] ?? order.payment_method)})`,
    "",
    `👤 ${esc(order.customer_name)}`,
    order.customer_email ? `✉️ ${esc(order.customer_email)}` : "",
    order.customer_phone ? `📱 <code>${esc(order.customer_phone)}</code>` : "",
    "",
    deliveries.length
      ? `📤 Terkirim: ${deliveries.length} item${deliveries.some((d) => d.account_email) ? ` (${deliveries
          .filter((d) => d.account_email)
          .map((d) => esc(d.account_email!))
          .slice(0, 3)
          .join(", ")})` : ""}`
      : "📤 Produk belum dikirim.",
  ].filter((l, i, arr) => l !== "" || (arr[i - 1] ?? "") !== "");

  const keyboard: InlineKeyboard = [];
  if (order.payment_status !== "paid") {
    keyboard.push([
      { text: "✅ Setujui bayar", callback_data: `o:ap:${order.id}` },
      { text: "❌ Tolak", callback_data: `o:rj:${order.id}` },
    ]);
  }
  keyboard.push([
    { text: "📤 Kirim produk", callback_data: `o:dl:${order.id}` },
    { text: "🔄 Ubah status", callback_data: `o:st:${order.id}` },
  ]);
  keyboard.push([
    { text: "🗑 Hapus", callback_data: `o:del:${order.id}` },
    { text: "⬅️ Pesanan", callback_data: "o:l:need:0" },
    BACK_TO_MENU,
  ]);

  await show(ctx, lines.join("\n").trim(), keyboard);
}

export async function startDelivery(ctx: BotContext, orderId: string) {
  const order = await queryOne<{ order_number: string; payment_status: string }>(
    `select order_number, payment_status from orders where id = $1`,
    [orderId],
  );
  if (!order) return show(ctx, "Order tidak ditemukan.", [[BACK_TO_MENU]]);
  await setState(ctx.chatId, "order_deliver", { orderId });
  const warn = order.payment_status !== "paid" ? "\n\n⚠️ Order ini <b>belum lunas</b>." : "";
  await show(
    ctx,
    `📤 <b>Kirim produk · ${esc(order.order_number)}</b>${warn}\n\nBalas dengan detail akun, satu akun per baris:\n<code>email|password|2fa|catatan</code>\n\nTeks bebas (link, kode, instruksi) juga bisa; pembeli melihatnya di halaman Status Pesanan.\n\n${CANCEL_HINT}`,
    [[{ text: "⬅️ Batal", callback_data: `o:v:${orderId}` }]],
  );
}

export async function handleDeliveryText(ctx: BotContext, orderId: string, text: string) {
  const res = await saveTextDelivery({ orderId, text, actorId: actorId(ctx) });
  if (!res.ok) {
    await show(ctx, `❌ ${esc(res.error)}\n\nKirim ulang detailnya atau /batal.`);
    return;
  }
  await clearState(ctx.chatId);
  const what = res.asText ? "Teks pengiriman tersimpan" : `${res.accounts} akun tersimpan`;
  await show(ctx, `✅ ${what}. Pembeli bisa melihatnya di halaman Status Pesanan.`, [
    [
      { text: "✔️ Tandai selesai", callback_data: `o:ss:${orderId}:${STATUS_CHOICES.indexOf("completed")}` },
      { text: "📦 Lihat order", callback_data: `o:v:${orderId}` },
    ],
    [{ text: "📦 Perlu dikirim", callback_data: "o:l:need:0" }, BACK_TO_MENU],
  ]);
}

export async function handleOrderCallback(ctx: BotContext, parts: string[]) {
  const [, action, a, b] = parts;
  switch (action) {
    case "l":
      return listOrders(ctx, (["need", "unpaid", "all"].includes(a) ? a : "need") as Filter, Number(b) || 0);
    case "v":
      await clearState(ctx.chatId);
      return viewOrder(ctx, a);
    case "ap": {
      if (!isUuid(a)) return;
      const res = await markOrderPaidAndFulfill({ orderId: a, actorId: actorId(ctx), allowCancelled: true });
      return viewOrder(ctx, a, res.ok ? "✅ Pembayaran disetujui." : "❌ Order tidak ditemukan.");
    }
    case "rj":
      return show(ctx, "Tolak pembayaran order ini?", [
        [
          { text: "Ya, tolak", callback_data: `o:rjy:${a}` },
          { text: "Batal", callback_data: `o:v:${a}` },
        ],
      ]);
    case "rjy":
      await rejectOrderPayment(a);
      return viewOrder(ctx, a, "❌ Pembayaran ditolak.");
    case "dl":
      return startDelivery(ctx, a);
    case "st":
      return show(ctx, "Pilih status baru:", [
        ...STATUS_CHOICES.map((s, i) => [
          { text: orderStatusLabel[s] ?? s, callback_data: `o:ss:${a}:${i}` },
        ]),
        [{ text: "⬅️ Kembali", callback_data: `o:v:${a}` }],
      ]);
    case "ss": {
      const status = STATUS_CHOICES[Number(b)];
      if (!status) return;
      const ok = await setOrderStatus(a, status);
      return viewOrder(ctx, a, ok ? `🔄 Status diubah ke ${orderStatusLabel[status] ?? status}.` : "❌ Gagal mengubah status.");
    }
    case "del":
      return show(
        ctx,
        "🗑 Hapus order ini? Item, token, pengiriman, dan data QRIS-nya ikut terhapus dan tidak bisa dikembalikan. Data CRM pembeli dihitung ulang.",
        [
          [
            { text: "Ya, hapus", callback_data: `o:dely:${a}` },
            { text: "Batal", callback_data: `o:v:${a}` },
          ],
        ],
      );
    case "dely": {
      const res = await deleteOrders([a]);
      return show(
        ctx,
        res.deleted
          ? `🗑 Order dihapus. CRM: ${res.crmUpdated} diperbarui, ${res.crmRemoved} dihapus.`
          : "Order sudah tidak ada.",
        [[{ text: "📦 Pesanan", callback_data: "o:l:need:0" }, BACK_TO_MENU]],
      );
    }
  }
}
