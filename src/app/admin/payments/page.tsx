import { updateSiteSettingsAction } from "@/lib/actions/settings";
import { requireAdmin } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";

export default async function AdminPaymentsPage() {
  await requireAdmin();
  const settings = await getSiteSettings();

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-[#18181B]">Pengaturan Pembayaran (QRIS &amp; E-Wallet)</h1>

      <form
        action={updateSiteSettingsAction}
        encType="multipart/form-data"
        className="grid max-w-4xl gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-6 text-[#1B1C1C] md:grid-cols-2"
      >
        <input type="hidden" name="logo_url" value={settings.logoUrl} />
        <input type="hidden" name="brand_text" value={settings.brandText} />
        <input type="hidden" name="site_url" value={settings.siteUrl} />
        <input type="hidden" name="admin_whatsapp" value={settings.adminWhatsApp} />
        <input type="hidden" name="ewallet_name" value={settings.ewalletName} />
        <input type="hidden" name="ewallet_number" value={settings.ewalletNumber} />

        <label className="grid gap-1.5 text-xs font-semibold text-[#434653]">
          <span>QRIS Image URL</span>
          <input name="qris_image_url" defaultValue={settings.qrisImageUrl} className="input font-mono text-xs" />
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-[#434653]">
          <span>Upload Gambar QRIS (JPG/PNG)</span>
          <input name="qris_image_file" type="file" accept="image/*" className="input py-2 text-xs" />
        </label>

        <label className="grid gap-1.5 text-xs font-semibold text-[#434653]">
          <span>GoPay — Nomor HP</span>
          <input name="gopay_number" defaultValue={settings.gopayNumber} className="input font-mono text-xs" />
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-[#434653]">
          <span>GoPay — Atas Nama</span>
          <input name="gopay_name" defaultValue={settings.gopayName} className="input text-xs" />
        </label>

        <label className="grid gap-1.5 text-xs font-semibold text-[#434653]">
          <span>ShopeePay — Nomor HP</span>
          <input name="shopeepay_number" defaultValue={settings.shopeepayNumber} className="input font-mono text-xs" />
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-[#434653]">
          <span>ShopeePay — Atas Nama</span>
          <input name="shopeepay_name" defaultValue={settings.shopeepayName} className="input text-xs" />
        </label>

        <label className="grid gap-1.5 text-xs font-semibold text-[#434653]">
          <span>DANA — Nomor HP</span>
          <input name="dana_number" defaultValue={settings.danaNumber} className="input font-mono text-xs" />
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-[#434653]">
          <span>DANA — Atas Nama</span>
          <input name="dana_name" defaultValue={settings.danaName} className="input text-xs" />
        </label>

        <label className="grid gap-1.5 text-xs font-semibold text-[#434653]">
          <span>OVO — Nomor HP</span>
          <input name="ovo_number" defaultValue={settings.ovoNumber} className="input font-mono text-xs" />
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-[#434653]">
          <span>OVO — Atas Nama</span>
          <input name="ovo_name" defaultValue={settings.ovoName} className="input text-xs" />
        </label>

        <label className="grid gap-1.5 text-xs font-semibold text-[#434653]">
          <span>Nama Bank</span>
          <input name="bank_name" defaultValue={settings.bankName} className="input text-xs" />
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-[#434653]">
          <span>Nomor Rekening</span>
          <input name="account_number" defaultValue={settings.accountNumber} className="input font-mono text-xs" />
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-[#434653] md:col-span-2">
          <span>Atas Nama Rekening Bank</span>
          <input name="account_name" defaultValue={settings.accountName} className="input text-xs" />
        </label>

        <button
          type="submit"
          className="pressable h-11 w-fit rounded-xl bg-[#1B2CC1] px-6 text-sm font-bold text-white hover:bg-[#16239E] md:col-span-2"
        >
          Simpan Pengaturan Pembayaran
        </button>
      </form>
    </div>
  );
}
