"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { isUuid, query, queryOne } from "@/lib/db";
import type { CrmSegment } from "@/types/store";

export async function upsertCrmCustomerAction(payload: {
  id?: string;
  name: string;
  phone: string;
  email?: string | null;
  city?: string | null;
  segment: CrmSegment;
  tags: string[];
  notes?: string | null;
  total_orders?: number;
  total_spent?: number;
}) {
  try {
    await requireAdmin();
  } catch (error) {
    return { ok: false as const, error: error instanceof Error ? error.message : "Akses ditolak." };
  }

  if (!payload.name.trim() || !payload.phone.trim()) {
    return { ok: false as const, error: "Nama dan nomor WhatsApp wajib diisi." };
  }

  const name = payload.name.trim();
  const phone = payload.phone.trim();
  const email = payload.email?.trim() || null;
  const city = payload.city?.trim() || null;
  const notes = payload.notes?.trim() || null;
  const totalOrders = Number(payload.total_orders ?? 0);
  const totalSpent = Number(payload.total_spent ?? 0);

  try {
    const row = isUuid(payload.id)
      ? await queryOne<{ id: string }>(
          `update crm_customers
           set name = $1, phone = $2, email = $3, city = $4, segment = $5,
               tags = $6, notes = $7, total_orders = $8, total_spent = $9
           where id = $10
           returning id`,
          [name, phone, email, city, payload.segment, payload.tags, notes, totalOrders, totalSpent, payload.id],
        )
      : await queryOne<{ id: string }>(
          `insert into crm_customers (
             name, phone, email, city, segment, tags, notes, total_orders, total_spent
           ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           returning id`,
          [name, phone, email, city, payload.segment, payload.tags, notes, totalOrders, totalSpent],
        );

    if (!row) {
      return { ok: false as const, error: "Gagal menyimpan data pelanggan." };
    }

    revalidatePath("/admin/crm");
    revalidatePath("/admin");
    return { ok: true as const, id: row.id };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Gagal menyimpan pelanggan CRM.",
    };
  }
}

export async function deleteCrmCustomerAction(id: string) {
  try {
    await requireAdmin();
  } catch (error) {
    return { ok: false as const, error: error instanceof Error ? error.message : "Akses ditolak." };
  }

  if (!isUuid(id)) {
    return { ok: true as const };
  }

  try {
    await query(`delete from crm_customers where id = $1`, [id]);
    revalidatePath("/admin/crm");
    revalidatePath("/admin");
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Gagal menghapus pelanggan CRM.",
    };
  }
}
