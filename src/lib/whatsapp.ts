import { formatRupiah } from "@/lib/format";
import { paymentConfig } from "@/lib/payment-config";

export const WHATSAPP_NUMBER = paymentConfig.adminWhatsApp;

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

export function whatsappUrl(message = "Halo admin Tiva Digital Mart, saya mau tanya produk.", number = WHATSAPP_NUMBER) {
  return `https://wa.me/${formatWhatsAppNumber(number)}?text=${encodeURIComponent(message)}`;
}

export function createAdminPaymentConfirmationMessage(order: WhatsAppOrder) {
  return `Halo admin Tiva Digital Mart, saya sudah melakukan pembayaran.\n\nNomor Order: ${order.order_number}\nNama: ${order.customer_name}\nTotal: ${formatRupiah(order.total)}\nMetode Pembayaran: ${order.payment_method}\n\nSaya akan kirim bukti pembayaran di chat ini. Mohon dicek dan di-approve.`;
}

export function createCustomerRedeemTokenMessage(order: WhatsAppOrder, token: string) {
  return `Halo kak ${order.customer_name}, pembayaran pesanan ${order.order_number} sudah kami konfirmasi.\n\nBerikut kode redeem produk kakak:\n\n${token}\n\nSilakan redeem di:\n${paymentConfig.siteUrl}/redeem\n\nTerima kasih sudah order di Tiva Digital Mart.`;
}
