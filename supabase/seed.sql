insert into categories (name, slug, description) values
('Produk Digital', 'produk-digital', 'Prompt AI, template, file digital, dan aset kreator.'),
('Setup Aesthetic', 'setup-aesthetic', 'Produk untuk bikin meja dan kamar lebih keren.'),
('Gaming Gear', 'gaming-gear', 'Gear gaming pilihan dengan harga ramah.'),
('Creator Tools', 'creator-tools', 'Tools untuk konten kreator, seller, dan pelajar.'),
('Bundle Promo', 'bundle-promo', 'Paket hemat produk pilihan.')
on conflict (slug) do update set name = excluded.name, description = excluded.description;

insert into products (name, slug, category_id, product_type, description, benefits, image_url, price, compare_at_price, cost_price, stock, weight, badge, supplier_link, digital_file_link, digital_delivery_note, is_active) values
('Tiva Creator Prompt Pack', 'tiva-creator-prompt-pack', (select id from categories where slug = 'produk-digital'), 'digital', 'Paket prompt AI siap pakai untuk ide konten, caption, script, dan jualan online.', array['Prompt siap pakai', 'Cocok untuk kreator dan seller', 'Bisa dipakai di ChatGPT dan Claude'], '/images/prod-prompt-pack.jpg', 19000, 49000, 5000, 999, null, 'Digital', null, 'https://drive.google.com/', 'Link file dikirim manual via WhatsApp setelah pembayaran dikonfirmasi.', true),
('Template Canva Promo Pack', 'template-canva-promo-pack', (select id from categories where slug = 'produk-digital'), 'digital', 'Template Canva untuk promo produk, story, feed, dan katalog jualan.', array['Mudah diedit', 'Desain modern', 'Cocok untuk UMKM'], '/images/prod-canva-pack.jpg', 35000, 59000, 8000, 999, null, 'Digital', null, 'https://drive.google.com/', 'Link template dikirim manual via WhatsApp setelah pembayaran.', true),
('RGB Strip Light Setup', 'rgb-strip-light-setup', (select id from categories where slug = 'setup-aesthetic'), 'physical', 'Lampu RGB strip untuk bikin setup meja lebih hidup dan aesthetic.', array['Warna RGB', 'Mudah dipasang', 'Cocok untuk meja setup'], '/images/prod-rgb-strip.jpg', 59000, 79000, 35000, 25, 300, 'Promo', 'https://supplier.example/rgb-strip', null, null, true),
('Mousepad Gaming Aesthetic', 'mousepad-gaming-aesthetic', (select id from categories where slug = 'gaming-gear'), 'physical', 'Mousepad gaming lebar dengan desain aesthetic untuk kerja dan main game.', array['Permukaan halus', 'Ukuran nyaman', 'Desain premium'], '/images/prod-mousepad.jpg', 49000, 69000, 28000, 30, 400, 'Best Seller', 'https://supplier.example/mousepad', null, null, true),
('Stand Headset Minimalis', 'stand-headset-minimalis', (select id from categories where slug = 'gaming-gear'), 'physical', 'Stand headset minimalis untuk setup meja rapi dan clean.', array['Meja lebih rapi', 'Desain minimalis', 'Material ringan'], '/images/prod-headset-stand.jpg', 55000, 75000, 32000, 20, 250, 'New', 'https://supplier.example/headset-stand', null, null, true),
('Ring Light Mini Creator', 'ring-light-mini-creator', (select id from categories where slug = 'creator-tools'), 'physical', 'Ring light mini untuk video, live, foto produk, dan kelas online.', array['Cahaya stabil', 'Ukuran portable', 'Cocok untuk konten'], '/images/prod-ring-light.jpg', 69000, 99000, 42000, 18, 500, 'Creator Pick', 'https://supplier.example/ring-light', null, null, true)
on conflict (slug) do update set
  name = excluded.name,
  category_id = excluded.category_id,
  product_type = excluded.product_type,
  description = excluded.description,
  benefits = excluded.benefits,
  image_url = coalesce(products.image_url, excluded.image_url),
  price = excluded.price,
  compare_at_price = excluded.compare_at_price,
  cost_price = excluded.cost_price,
  stock = excluded.stock,
  weight = excluded.weight,
  badge = excluded.badge,
  supplier_link = excluded.supplier_link,
  digital_file_link = excluded.digital_file_link,
  digital_delivery_note = excluded.digital_delivery_note,
  is_active = excluded.is_active;
