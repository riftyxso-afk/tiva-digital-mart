import { ProductsWorkspace } from "@/components/admin/products-workspace";
import { getAdminProductsData } from "@/lib/admin-crm";
import { requireAdmin } from "@/lib/auth";

export default async function AdminProductsPage() {
  await requireAdmin();
  const data = await getAdminProductsData();
  return (
    <ProductsWorkspace
      initialProducts={data.products}
      initialCategories={data.categories}
    />
  );
}
