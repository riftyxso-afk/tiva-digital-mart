import { PromosSettingsWorkspace } from "@/components/admin/promos-settings-workspace";
import { getAdminPromosAndSettingsData } from "@/lib/admin-crm";
import { requireAdmin } from "@/lib/auth";

export default async function AdminPromoCodesPage() {
  await requireAdmin();
  const data = await getAdminPromosAndSettingsData();
  return (
    <PromosSettingsWorkspace
      initialCodes={data.promoCodes}
      initialProofs={data.shareProofs}
      initialPopups={data.popups}
      initialSettings={data.settings}
    />
  );
}
