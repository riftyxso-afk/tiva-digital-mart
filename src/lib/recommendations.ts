import { isUuid, query, toIsoString } from "@/lib/db";
import type { Category, Product } from "@/types/store";

type ProductJoinRow = {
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
  digital_file_url: string | null;
  digital_delivery_note: string | null;
  delivery_format?: string | null;
  delivery_file_name?: string | null;
  delivery_file_content?: string | null;
  has_warranty?: boolean | null;
  warranty_text?: string | null;
  is_active: boolean;
  created_at: Date | string;
  updated_at: Date | string;
  cat_id: string | null;
  cat_name: string | null;
  cat_slug: string | null;
  cat_description: string | null;
  cat_created_at: Date | string | null;
};

export function mapProductRow(row: ProductJoinRow): Product {
  const category: Category | null = row.cat_id
    ? {
        id: row.cat_id,
        name: row.cat_name ?? "",
        slug: row.cat_slug ?? "",
        description: row.cat_description,
        created_at: toIsoString(row.cat_created_at),
      }
    : null;

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    category_id: row.category_id,
    product_type: row.product_type,
    description: row.description,
    benefits: Array.isArray(row.benefits) ? row.benefits : [],
    image_url: row.image_url,
    price: Number(row.price),
    compare_at_price: row.compare_at_price != null ? Number(row.compare_at_price) : null,
    cost_price: row.cost_price != null ? Number(row.cost_price) : null,
    stock: Number(row.stock ?? 0),
    weight: row.weight != null ? Number(row.weight) : null,
    badge: row.badge,
    supplier_link: row.supplier_link,
    digital_file_link: row.digital_file_link,
    digital_file_url: row.digital_file_url,
    digital_delivery_note: row.digital_delivery_note,
    delivery_format: (row.delivery_format as Product["delivery_format"]) ?? "link",
    delivery_file_name: row.delivery_file_name ?? null,
    delivery_file_content: row.delivery_file_content ?? null,
    has_warranty: Boolean(row.has_warranty),
    warranty_text: row.warranty_text ? String(row.warranty_text) : null,
    is_active: Boolean(row.is_active),
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
    categories: category,
  };
}

export async function getRecommendedProducts(input?: {
  productId?: string;
  categoryId?: string | null;
  limit?: number;
}): Promise<Product[]> {
  const limit = input?.limit ?? 6;
  const conditions = ["p.is_active = true"];
  const params: unknown[] = [];

  if (isUuid(input?.categoryId)) {
    params.push(input.categoryId);
    conditions.push(`p.category_id = $${params.length}`);
  }
  if (isUuid(input?.productId)) {
    params.push(input.productId);
    conditions.push(`p.id <> $${params.length}`);
  }

  params.push(limit);

  const rows = await query<ProductJoinRow>(
    `select
       p.*,
       c.id as cat_id,
       c.name as cat_name,
       c.slug as cat_slug,
       c.description as cat_description,
       c.created_at as cat_created_at
     from products p
     left join categories c on c.id = p.category_id
     where ${conditions.join(" and ")}
     order by p.created_at desc
     limit $${params.length}`,
    params,
  );

  return rows.map(mapProductRow);
}
