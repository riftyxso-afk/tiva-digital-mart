
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

type WhatsAppOrder = {
  order_number: string;
  customer_name: string;
  customer_phone?: string | null;
  total: number;
  payment_method: string;
};

export function formatWhatsAppNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("62")) return digits;
  return digits;
}

/** Admin-only helper: opens a chat with a customer number. Never used with the store's own number. */
export function whatsappUrl(message: string, number: string) {
  return `https://wa.me/${formatWhatsAppNumber(number)}?text=${encodeURIComponent(message)}`;
}

export function createCustomerRedeemTokenMessage(order: WhatsAppOrder, token: string) {
  return `Halo kak ${order.customer_name}, pembayaran pesanan ${order.order_number} sudah kami konfirmasi.\n\nBerikut kode redeem produk kakak:\n\n${token}\n\nSilakan redeem di:\n${SITE_URL}/redeem\n\nTerima kasih sudah order di Crestt Digital.`;
}
