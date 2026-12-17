import { z } from "zod";

export const checkoutSchema = z.object({
  customer_name: z.string().trim().optional().or(z.literal("")),
  customer_phone: z.string().trim().min(9, "Nomor HP tidak valid"),
  customer_email: z.string().trim().email("Email wajib diisi dengan format yang valid"),
  address: z.string().trim().optional().or(z.literal("")),
  province: z.string().trim().optional().or(z.literal("")),
  city: z.string().trim().optional().or(z.literal("")),
  district: z.string().trim().optional().or(z.literal("")),
  postal_code: z.string().trim().optional().or(z.literal("")),
  note: z.string().optional(),
  payment_method: z.literal("qris", { error: "Pembayaran hanya tersedia lewat QRIS." }),
  shipping_method: z.string().min(1, "Pilih metode pengiriman").optional().default("digital"),
});

export const productSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2),
  category_id: z.string().uuid(),
  product_type: z.enum(["digital", "physical"]),
  description: z.string().min(5),
  benefits: z.string().optional(),
  image_url: z.string().optional(),
  price: z.coerce.number().int().min(0),
  compare_at_price: z.coerce.number().int().min(0).optional().or(z.literal("")),
  cost_price: z.coerce.number().int().min(0).optional().or(z.literal("")),
  stock: z.coerce.number().int().min(0),
  weight: z.coerce.number().int().min(0).optional().or(z.literal("")),
  badge: z.string().optional(),
  supplier_link: z.string().optional(),
  digital_file_link: z.string().optional(),
  digital_delivery_note: z.string().optional(),
  has_warranty: z.boolean().default(false),
  warranty_text: z.string().optional(),
  is_active: z.boolean().default(true),
});

export const categorySchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2),
  description: z.string().optional(),
});
