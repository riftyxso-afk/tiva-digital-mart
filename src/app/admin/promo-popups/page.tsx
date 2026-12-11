import { PromoPopupManager } from "@/components/admin/promo-popup-manager";
import { fetchAllPromoPopups } from "@/lib/admin-crm";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminPromoPopupsPage() {
  await requireAdmin();
  const popups = await fetchAllPromoPopups();

  return <PromoPopupManager initialPopups={popups} />;
}
