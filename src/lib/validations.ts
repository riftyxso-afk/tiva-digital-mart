import { z } from "zod";

export const checkoutSchema = z.object({
  customer_name: z.string().min(2, "Nama wajib diisi"),
  customer_phone: z.string().min(9, "Nomor WhatsApp tidak valid"),
  customer_email: z.string().email("Email tidak valid").optional().or(z.literal("")),
  address: z.string().min(8, "Alamat wajib diisi"),
  province: z.string().min(2, "Provinsi wajib diisi"),
  city: z.string().min(2, "Kota wajib diisi"),
  district: z.string().min(2, "Kecamatan wajib diisi"),
  postal_code: z.string().min(4, "Kode pos wajib diisi"),
  note: z.string().optional(),
  payment_method: z.string().min(1, "Pilih metode pembayaran"),
  shipping_method: z.string().min(1, "Pilih metode pengiriman"),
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
  is_active: z.boolean().default(true),
});

export const categorySchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2),
  description: z.string().optional(),
});
