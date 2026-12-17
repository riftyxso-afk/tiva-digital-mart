export const paymentConfig = {
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  // Admin WhatsApp is no longer shown anywhere on the storefront.
  adminWhatsApp: "",
  qrisImageUrl: process.env.NEXT_PUBLIC_PAYMENT_QRIS_IMAGE_URL || "",
  bankName: process.env.NEXT_PUBLIC_PAYMENT_BANK_NAME || "",
  accountNumber: process.env.NEXT_PUBLIC_PAYMENT_ACCOUNT_NUMBER || "",
  accountName: process.env.NEXT_PUBLIC_PAYMENT_ACCOUNT_NAME || "",
  ewalletName: process.env.NEXT_PUBLIC_PAYMENT_EWALLET_NAME || "",
  ewalletNumber: process.env.NEXT_PUBLIC_PAYMENT_EWALLET_NUMBER || "",
  gopayNumber: process.env.NEXT_PUBLIC_PAYMENT_GOPAY_NUMBER || "",
  gopayName: process.env.NEXT_PUBLIC_PAYMENT_GOPAY_NAME || "",
  shopeepayNumber: process.env.NEXT_PUBLIC_PAYMENT_SHOPEEPAY_NUMBER || "",
  shopeepayName: process.env.NEXT_PUBLIC_PAYMENT_SHOPEEPAY_NAME || "",
  danaNumber: process.env.NEXT_PUBLIC_PAYMENT_DANA_NUMBER || "",
  danaName: process.env.NEXT_PUBLIC_PAYMENT_DANA_NAME || "",
  ovoNumber: process.env.NEXT_PUBLIC_PAYMENT_OVO_NUMBER || "",
  ovoName: process.env.NEXT_PUBLIC_PAYMENT_OVO_NAME || "",
};
