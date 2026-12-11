import { OrdersWorkspace } from "@/components/admin/orders-workspace";
import { getAdminOrdersData } from "@/lib/admin-crm";
import { requireAdmin } from "@/lib/auth";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const data = await getAdminOrdersData();
  return <OrdersWorkspace initialOrders={data.orders} initialSelectedId={params.selected} />;
}
