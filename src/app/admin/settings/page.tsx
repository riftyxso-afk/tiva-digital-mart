import { PromosSettingsWorkspace } from "@/components/admin/promos-settings-workspace";
import { TelegramNotifySettings } from "@/components/admin/telegram-notify-settings";
import { getAdminPromosAndSettingsData } from "@/lib/admin-crm";
import { requireAdmin } from "@/lib/auth";
import { getTelegramStatus } from "@/lib/telegram";

export default async function AdminSettingsPage() {
  await requireAdmin();
  const [data, telegramStatus] = await Promise.all([getAdminPromosAndSettingsData(), getTelegramStatus()]);
  return (
    <div className="space-y-5">
      <PromosSettingsWorkspace
        initialCodes={data.promoCodes}
        initialProofs={data.shareProofs}
        initialPopups={data.popups}
        initialSettings={data.settings}
      />
      <TelegramNotifySettings initialStatus={telegramStatus} />
    </div>
  );
}
