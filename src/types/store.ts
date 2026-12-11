export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  created_at: string;
};

export type DeliveryFormat = "link" | "account_credentials" | "txt_file";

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
  delivery_format?: DeliveryFormat;
  delivery_file_name?: string | null;
  delivery_file_content?: string | null;
  has_warranty: boolean;
  warranty_text: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  categories?: Category | null;
};

export type ProductInventoryItem = {
  id: string;
  product_id: string;
  account_email: string;
  account_password: string;
  two_factor_secret: string | null;
  extra_note: string | null;
  raw_line: string | null;
  status: "available" | "assigned" | "revoked";
  order_id: string | null;
  assigned_at: string | null;
  created_at: string;
};

export type OrderDelivery = {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  delivery_type: "account" | "txt_file" | "link";
  account_email: string | null;
  account_password: string | null;
  two_factor_secret: string | null;
  extra_note: string | null;
  txt_file_name: string | null;
  txt_file_content: string | null;
  delivered_by: string | null;
  delivered_at: string;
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
  order_status:
    | "pending"
    | "waiting_payment"
    | "waiting_verification"
    | "approved"
    | "payment_rejected"
    | "processing"
    | "shipped"
    | "completed"
    | "cancelled";
  tracking_number: string | null;
  duitku_reference: string | null;
  duitku_payment_url: string | null;
  duitku_va_number: string | null;
  paid_at: string | null;
  payment_proof_url: string | null;
  payment_proof_note?: string | null;
  payment_proof_submitted_at?: string | null;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
  redeem_tokens?: RedeemToken[];
  order_deliveries?: OrderDelivery[];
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
  gopayNumber: string;
  gopayName: string;
  shopeepayNumber: string;
  shopeepayName: string;
  danaNumber: string;
  danaName: string;
  ovoNumber: string;
  ovoName: string;
};

export type PromoPopup = {
  id: string;
  title: string;
  body: string | null;
  image_url: string | null;
  cta_label: string | null;
  cta_url: string | null;
  popup_type: "promo" | "announcement";
  highlight_text: string | null;
  cta_prefix: string | null;
  display_mode: "card" | "poster";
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

export type CrmSegment = "vip" | "repeat" | "leads" | "followup";

export type CrmCustomer = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  city: string | null;
  segment: CrmSegment;
  tags: string[];
  notes: string | null;
  total_orders: number;
  total_spent: number;
  token_claims?: number;
  last_order_at: string | null;
  created_at: string;
  recent_orders?: {
    id: string;
    order_number: string;
    product_name: string;
    total: number;
    status: string;
    created_at: string;
  }[];
};

export type ChatSessionMode = "ai" | "human";
export type ChatSessionStatus = "open" | "waiting_admin" | "active_admin" | "closed";
export type ChatSenderRole = "customer" | "ai" | "admin" | "system";

export type ChatSession = {
  id: string;
  session_token: string;
  user_id: string | null;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  mode: ChatSessionMode;
  status: ChatSessionStatus;
  unread_admin_count: number;
  unread_customer_count: number;
  last_message_preview: string | null;
  last_message_at: string;
  created_at: string;
  updated_at: string;
};

export type ChatMessage = {
  id: string;
  session_id: string;
  sender_role: ChatSenderRole;
  sender_name: string | null;
  content: string;
  created_at: string;
};
