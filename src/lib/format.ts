export const formatRupiah = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

export const formatDate = (value: string) =>
  new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));

export const paymentStatusLabel: Record<string, string> = {
  pending: "Menunggu Pembayaran",
  paid: "Sudah Dibayar",
  failed: "Gagal",
  refunded: "Dikembalikan",
  rejected: "Ditolak",
};

export const orderStatusLabel: Record<string, string> = {
  pending: "Pending",
  waiting_payment: "Menunggu Pembayaran",
  waiting_verification: "Menunggu Verifikasi Bukti TF",
  approved: "Pembayaran Approved",
  payment_rejected: "Pembayaran Ditolak",
  processing: "Diproses",
  shipped: "Dikirim",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

export const paymentMethodLabel: Record<string, string> = {
  qris: "QRIS",
  gopay: "GoPay",
  shopeepay: "ShopeePay",
  dana: "DANA",
  ovo: "OVO",
  transfer_bank: "Transfer Bank",
};
