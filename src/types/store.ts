export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  created_at: string;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  category_id: string | null;
  product_type: "digital" | "physical";
  description: string | null;
  benefits: string[] | null;
  image_url: string | null;
  price: number;
  compare_at_price: number | null;
  cost_price: number | null;
  stock: number;
  weight: number | null;
  badge: string | null;
  supplier_link: string | null;
  digital_file_link: string | null;
  digital_file_url?: string | null;
  digital_delivery_note: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  categories?: Category | null;
};

export type CartItem = {
  id: string;
  slug: string;
  name: string;
  price: number;
  compare_at_price?: number | null;
  image_url?: string | null;
  product_type: "digital" | "physical";
  quantity: number;
};

export type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  address: string;
  province: string;
  city: string;
  district: string;
  postal_code: string;
  note: string | null;
  payment_method: string;
  shipping_method: string;
  subtotal: number;
  shipping_cost: number;
  admin_fee: number;
  total: number;
  payment_status: "pending" | "paid" | "failed" | "refunded" | "rejected";
  order_status: "pending" | "waiting_payment" | "approved" | "payment_rejected" | "processing" | "shipped" | "completed" | "cancelled";
  tracking_number: string | null;
  duitku_reference: string | null;
  duitku_payment_url: string | null;
  duitku_va_number: string | null;
  paid_at: string | null;
  payment_proof_url: string | null;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
  redeem_tokens?: RedeemToken[];
};

export type RedeemToken = {
  id: string;
  token: string;
  order_id: string;
  product_id: string | null;
  status: "active" | "used" | "expired" | "cancelled";
  is_used: boolean;
  used_at: string | null;
  expires_at: string | null;
  created_at: string;
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  price: number;
  quantity: number;
  cost_price: number | null;
  supplier_link: string | null;
  created_at: string;
};

export type SiteSettings = {
  logoUrl: string;
  brandText: string;
  siteUrl: string;
  adminWhatsApp: string;
  qrisImageUrl: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  ewalletName: string;
  ewalletNumber: string;
};

export type PromoPopup = {
  id: string;
  title: string;
  body: string | null;
  image_url: string | null;
  cta_label: string | null;
  cta_url: string | null;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  updated_at: string;
};

export type PromoCode = {
  id: string;
  code: string;
  description: string | null;
  discount_type: "percent" | "fixed";
  discount_value: number;
  requires_share_proof: boolean;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ShareProof = {
  id: string;
  order_id: string | null;
  customer_phone: string | null;
  customer_email: string | null;
  promo_code: string;
  proof_image_url: string | null;
  proof_text: string | null;
  status: "pending" | "approved" | "rejected";
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
};
