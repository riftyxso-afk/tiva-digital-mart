export const paymentConfig = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  adminWhatsApp: process.env.NEXT_PUBLIC_WHATSAPP_ADMIN || "6285155031983",
  qrisImageUrl: process.env.NEXT_PUBLIC_PAYMENT_QRIS_IMAGE_URL || "",
  bankName: process.env.NEXT_PUBLIC_PAYMENT_BANK_NAME || "",
  accountNumber: process.env.NEXT_PUBLIC_PAYMENT_ACCOUNT_NUMBER || "",
  accountName: process.env.NEXT_PUBLIC_PAYMENT_ACCOUNT_NAME || "",
  ewalletName: process.env.NEXT_PUBLIC_PAYMENT_EWALLET_NAME || "",
  ewalletNumber: process.env.NEXT_PUBLIC_PAYMENT_EWALLET_NUMBER || "",
};
