import { CrmWorkspace } from "@/components/admin/crm-workspace";
import { getAdminOverviewData } from "@/lib/admin-crm";
import { requireAdmin } from "@/lib/auth";

export default async function AdminCrmPage() {
  await requireAdmin();
  const data = await getAdminOverviewData();
  return <CrmWorkspace initialCustomers={data.customers} />;
}
