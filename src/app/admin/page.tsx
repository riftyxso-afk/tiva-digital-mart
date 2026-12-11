import { OverviewDashboard } from "@/components/admin/overview-dashboard";
import { getAdminOverviewData } from "@/lib/admin-crm";
import { requireAdmin } from "@/lib/auth";

export default async function AdminDashboardPage() {
  const admin = await requireAdmin();
  const data = await getAdminOverviewData();
  return (
    <OverviewDashboard
      adminName={admin.fullName}
      orders={data.orders}
      products={data.products}
      customers={data.customers}
      promoCodes={data.promoCodes}
    />
  );
}
