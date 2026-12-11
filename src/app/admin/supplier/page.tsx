import { SupplierWorkspace } from "@/components/admin/supplier-workspace";
import { loadSupplierCatalogAction } from "@/lib/actions/supplier";
import { fetchAllCategories } from "@/lib/admin-crm";
import { requireAdmin } from "@/lib/auth";

export default async function AdminSupplierPage() {
  await requireAdmin();
  const [catalog, categories] = await Promise.all([
    loadSupplierCatalogAction(),
    fetchAllCategories(),
  ]);

  return (
    <SupplierWorkspace
      initialConfigured={catalog.configured}
      initialBaseUrl={catalog.baseUrl}
      initialBalance={catalog.balance}
      initialProducts={catalog.products}
      initialImportedIds={catalog.importedSupplierIds}
      initialError={catalog.error}
      categories={categories}
    />
  );
}
