import { deleteCategoryAction, upsertCategoryAction } from "@/lib/actions/admin";
import { fetchAllCategories } from "@/lib/admin-crm";
import { requireAdmin } from "@/lib/auth";

export default async function AdminCategoriesPage() {
  await requireAdmin();
  const categories = await fetchAllCategories();

  async function saveCategoryForm(formData: FormData) {
    "use server";
    await upsertCategoryAction(formData);
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-[#18181B]">Kelola Kategori</h1>

      <form action={saveCategoryForm} className="grid gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-5 md:grid-cols-3">
        <input name="name" placeholder="Nama kategori" className="input" required />
        <input name="slug" placeholder="slug-kategori" className="input" required />
        <input name="description" placeholder="Deskripsi" className="input" />
        <button
          type="submit"
          className="pressable h-11 rounded-xl bg-[#1B2CC1] px-5 text-sm font-bold text-white hover:bg-[#16239E] md:col-span-3 md:w-fit"
        >
          + Tambah Kategori
        </button>
      </form>

      <div className="grid gap-3">
        {categories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-8 text-center text-sm text-[#71717A]">
            Belum ada kategori di database. Tambahkan kategori pertamamu di atas.
          </div>
        ) : (
          categories.map((category) => (
            <div key={category.id} className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
              <form action={saveCategoryForm} className="grid gap-3 md:grid-cols-[1fr_1fr_2fr_auto_auto]">
                <input type="hidden" name="id" value={category.id} />
                <input name="name" defaultValue={category.name} className="input" />
                <input name="slug" defaultValue={category.slug} className="input" />
                <input name="description" defaultValue={category.description ?? ""} className="input" />
                <button
                  type="submit"
                  className="pressable h-11 rounded-xl bg-[#1B2CC1] px-4 text-xs font-bold text-white hover:bg-[#16239E]"
                >
                  Simpan
                </button>
                <button
                  type="submit"
                  formAction={deleteCategoryAction}
                  className="pressable h-11 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 text-xs font-bold text-[#DC2626] hover:bg-[#DC2626] hover:text-white"
                >
                  Hapus
                </button>
              </form>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
