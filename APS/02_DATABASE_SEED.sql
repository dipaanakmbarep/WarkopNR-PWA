-- ============================================================================
-- WARKOP NR POS PWA — OFFICIAL SEED & OPERATOR SETUP (02)
-- Jalankan script ini SETELAH APS/01_DATABASE_COMPLETE.sql di Supabase SQL Editor.
-- Mencakup:
--   Section A: Panduan Inisialisasi 2 Akun Resmi (Owner 1 & Kasir 1)
--   Section B: 60 Menu Resmi (dengan slug category) & 54 Varian (Idempotent ON CONFLICT)
-- ============================================================================

-- ============================================================================
-- SECTION A: INISIALISASI 2 AKUN RESMI (Owner 1 & Kasir 1)
-- ============================================================================
-- CARA 1 (Direkomendasikan untuk Supabase Cloud / Dashboard):
--   1. Buka Supabase Dashboard -> Authentication -> Users -> Add user:
--      - User 1: email = owner@test.com, password = <SET_AMAN_ATAU_DEV_PASSWORD> (Auto Confirm User)
--      - User 2: email = kasir@test.com, password = <SET_AMAN_ATAU_DEV_PASSWORD> (Auto Confirm User)
--   2. Trigger on_auth_user_created (public.handle_new_auth_user()) otomatis membuat
--      baris di public.profiles dengan role default 'kasir'::public.app_role.
--      Jalankan UPDATE di bawah di SQL Editor untuk menyelaraskan nama & role:
--
--      UPDATE public.profiles
--      SET display_name = 'Owner 1', role = 'owner'::public.app_role, is_active = TRUE
--      WHERE id = (SELECT id FROM auth.users WHERE email = 'owner@test.com');
--
--      UPDATE public.profiles
--      SET display_name = 'Kasir 1', role = 'kasir'::public.app_role, is_active = TRUE
--      WHERE id = (SELECT id FROM auth.users WHERE email = 'kasir@test.com');
--
-- CARA 2 (Otomatis via SQL Editor / Supabase Lokal):
--   Ganti placeholder '<GANTI_PASSWORD_DEV>' sebelum menjalankan blok di bawah
--   (untuk suite E2E Playwright lokal, gunakan password dev yang sesuai).
--
-- DO 
-- DECLARE
--     v_owner_id UUID := '11111111-1111-1111-1111-111111111111'::uuid;
--     v_kasir_id UUID := '22222222-2222-2222-2222-222222222222'::uuid;
-- BEGIN
--     -- 1. Akun Owner 1 (owner@test.com)
--     INSERT INTO auth.users (
--         id, instance_id, email, encrypted_password, email_confirmed_at,
--         raw_app_meta_data, raw_user_meta_data, aud, role, created_at, updated_at
--     ) VALUES (
--         v_owner_id,
--         '00000000-0000-0000-0000-000000000000'::uuid,
--         'owner@test.com',
--         crypt('<GANTI_PASSWORD_DEV>', gen_salt('bf')),
--         NOW(),
--         '{"provider":"email","providers":["email"]}'::jsonb,
--         '{"display_name":"Owner 1"}'::jsonb,
--         'authenticated',
--         'authenticated',
--         NOW(),
--         NOW()
--     ) ON CONFLICT (id) DO NOTHING;
--
--     INSERT INTO public.profiles (id, display_name, role, is_active)
--     VALUES (v_owner_id, 'Owner 1', 'owner'::public.app_role, TRUE)
--     ON CONFLICT (id) DO UPDATE SET
--         display_name = 'Owner 1',
--         role = 'owner'::public.app_role,
--         is_active = TRUE;
--
--     -- 2. Akun Kasir 1 (kasir@test.com)
--     INSERT INTO auth.users (
--         id, instance_id, email, encrypted_password, email_confirmed_at,
--         raw_app_meta_data, raw_user_meta_data, aud, role, created_at, updated_at
--     ) VALUES (
--         v_kasir_id,
--         '00000000-0000-0000-0000-000000000000'::uuid,
--         'kasir@test.com',
--         crypt('<GANTI_PASSWORD_DEV>', gen_salt('bf')),
--         NOW(),
--         '{"provider":"email","providers":["email"]}'::jsonb,
--         '{"display_name":"Kasir 1"}'::jsonb,
--         'authenticated',
--         'authenticated',
--         NOW(),
--         NOW()
--     ) ON CONFLICT (id) DO NOTHING;
--
--     INSERT INTO public.profiles (id, display_name, role, is_active)
--     VALUES (v_kasir_id, 'Kasir 1', 'kasir'::public.app_role, TRUE)
--     ON CONFLICT (id) DO UPDATE SET
--         display_name = 'Kasir 1',
--         role = 'kasir'::public.app_role,
--         is_active = TRUE;
-- END ;

-- ============================================================================
-- SECTION B: SEED MASTER KATALOG (Verbatim dari supabase/seed.sql)
-- ============================================================================
-- ============================================================================
-- WARKOP NR POS PWA - OFFICIAL MASTER CATALOG SEED (db_new Schema)
-- Catalog: Exactly 60 Menus (with category slugs) & 54 Variants
-- Updated: 2026-12-03
-- ============================================================================

DO $$
DECLARE
    v_menu_count INTEGER;
    v_variant_count INTEGER;
BEGIN
    -- 1. SEED MENUS (60 Menus)
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('189b1575-a643-589d-b0c8-a0eb1438703c'::uuid, 'Arabica NR', 'kopi', 5000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('d07b0d3e-640d-59be-8c90-19d87a75a79a'::uuid, 'Beng-Beng', 'minuman_es', 6000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('dcb78aa1-e15b-50ba-8b6c-a1cb76a67a97'::uuid, 'Bronto', 'kopi', 4000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('9df22561-4db7-51a3-8628-fcc75eb2eb3e'::uuid, 'Bronto Susu', 'kopi', 6000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('9018e9ba-95d3-5789-ba12-fcd2bb869e84'::uuid, 'Chocolatos', 'minuman_es', 6000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('b7a87d2a-250e-58c7-9e6f-9e0aedc4fbcb'::uuid, 'Dancow', 'minuman_es', 8000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('e11a4d2f-e2da-57b0-8613-b384b9ba398c'::uuid, 'Dancow', 'minuman_panas', 7000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('a8454406-88c9-5f50-8f44-16e8ced955dc'::uuid, 'Es Sari Ketan Hitam', 'minuman_es', 5000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('4f0ea390-c009-59f0-ada0-2372421b2ba4'::uuid, 'Es Sari Ketan Hitam Susu', 'minuman_es', 6000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('8a9f6bcc-51c6-5732-b34a-ec27a73a698b'::uuid, 'Es Susu Tape', 'minuman_es', 7000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::uuid, 'Es Teh', 'minuman_es', 4000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('00b428e9-be39-51e8-b310-68c2bc2cdfb0'::uuid, 'Extra Joss', 'minuman_es', 6000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('8ff3b3b9-e286-59af-bc2a-9776f1e60a9e'::uuid, 'Good Day Cappuccino', 'minuman_es', 7000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('ffb56e21-b297-594b-a705-a12ab3e63231'::uuid, 'Good Day Freeze', 'minuman_es', 7000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('9939143a-00ad-5dac-ae5b-236df379ac53'::uuid, 'Hi-Lo', 'minuman_es', 6000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('0e95bcb6-ef0c-57db-b448-afad88d7b477'::uuid, 'Ijo Susu Waris', 'kopi', 7000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('cef6cf84-fdd7-528a-973f-330cfbf03c61'::uuid, 'Ijo Waris', 'kopi', 7000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('0c301bfd-eb8b-5b93-a5ad-92b157506619'::uuid, 'Indomilk', 'minuman_es', 5000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('78065182-c2cd-5589-b301-1ec64b738272'::uuid, 'Indomilk', 'minuman_panas', 5000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('beb7b0d5-262c-556a-bc59-1190bff61304'::uuid, 'Jahe', 'minuman_panas', 7000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('c1c938e1-8f2c-52da-97a5-ec8871a3aac5'::uuid, 'Jahe Susu', 'minuman_panas', 8000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('d9acec21-8ac3-5487-87c7-41bf61cd2f93'::uuid, 'Joshua', 'minuman_es', 7000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('291b9fc2-0955-5675-8923-c20d497e3256'::uuid, 'Kentang Goreng', 'snack', 8000.00, 49, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('e10bee41-2d13-512f-86d9-fac8eb97aeb0'::uuid, 'Kopi Aren Susu', 'kopi', 6000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('7777ab18-063e-5c2d-a52b-7a024b0592cf'::uuid, 'Kopi Coklat', 'kopi', 7000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid, 'Kopi Hitam', 'kopi', 5000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('0f0650a6-a829-5bb3-9a4e-15c40cacca41'::uuid, 'Kopi Jahe', 'minuman_panas', 7000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('dddddddd-dddd-dddd-dddd-dddddddddddd'::uuid, 'Kopi Langka', 'kopi', 15000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('066f6bac-9dc6-50cd-954e-41603dad67bd'::uuid, 'Kuku Bima', 'minuman_es', 5000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('dc5f871a-0e3e-5557-9129-d133cc6fbffd'::uuid, 'Kuku Bima Susu', 'minuman_es', 6000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('748ec7a5-5305-5338-8f51-b9840a38cd68'::uuid, 'Lemon Tea', 'minuman_es', 5000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('74c22786-b3a6-5c0e-a84c-bf53fdd0d418'::uuid, 'Maxtea Tarik', 'minuman_es', 7000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('cccccccc-cccc-cccc-cccc-cccccccccccc'::uuid, 'Menu Nonaktif', 'kopi', 10000.00, 50, NULL, FALSE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('7175a91b-31b2-5756-a377-38060639f799'::uuid, 'Mie Alloy (Goreng + Rebus)', 'mie', 12000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('eecaf30a-54b7-5fed-8d2b-e994f38241bb'::uuid, 'Mie Goreng', 'mie', 7000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('87146576-1d67-5d8c-a891-76bb5a56f87f'::uuid, 'Mie Goreng Dobel', 'mie', 12000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('77cf6a2a-51b0-5558-a6d1-fc0bc2f5b78f'::uuid, 'Mie Nyemek', 'mie', 9000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('36e9b7ad-2038-5783-acf5-280ab316d4e6'::uuid, 'Mie Rebus', 'mie', 7000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('35c939b8-638d-5d46-ab19-d3d09c9c3add'::uuid, 'Mie Rebus Dobel', 'mie', 12000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('72ae0bfc-f2e0-5bb5-b79a-05501787aa70'::uuid, 'Milo', 'minuman_es', 6000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('c514a1c1-f06a-5e8c-b5f4-e45ecf339585'::uuid, 'Milo Susu', 'minuman_es', 7000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('f2c4dde8-fdcb-5dbc-a541-83277b3cf57b'::uuid, 'Mix Platter', 'snack', 12000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('04ea2c6f-235d-5efc-a9df-e6ad819d2bd1'::uuid, 'Nasi Sambel Ayam Suwir', 'nasi', 12000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('49863aa7-ed71-509a-80ec-b329a94eea3d'::uuid, 'Nasi Sambel Mix 2', 'nasi', 15000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('0aff47f6-2f31-5566-93c8-0b4060e96b39'::uuid, 'Nasi Sambel Mix 3', 'nasi', 18000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('9334afb4-1bea-5f16-945d-34448f6e1a0e'::uuid, 'Nasi Sambel Pelo Ati', 'nasi', 12000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('bff66a7e-f8ca-531b-b6a6-1120c049b20e'::uuid, 'Nasi Sambel Usus', 'nasi', 12000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('67f5bb20-bbe9-50b0-b74b-f5e5bdd6500d'::uuid, 'Nasi Telor', 'nasi', 8000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('64fcd62a-53cc-5a1c-8836-1eb3e8800385'::uuid, 'Nasi Telor Sosis', 'nasi', 12000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('9339fc59-df79-5eec-b138-36f4cb222450'::uuid, 'Nugget', 'snack', 8000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('7317332a-67fd-56d9-9ae7-5985e27b9398'::uuid, 'Nutrisari', 'minuman_es', 5000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('e93cb040-03d8-51af-977d-fa741c621623'::uuid, 'Robusta NR', 'kopi', 5000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('81a5c7ee-52f4-5d5c-83c7-93895ef59ffc'::uuid, 'Sasetan', 'kopi', 5000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('8956d536-0204-5ad2-aba4-66bb483c0bc6'::uuid, 'Soda Gembira', 'minuman_es', 10000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('984abb5c-4faf-51aa-98a1-5c4a536d0072'::uuid, 'Sosis', 'snack', 8000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('a365f387-7368-5290-a222-de8a32540ae7'::uuid, 'Teh', 'minuman_panas', 4000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('f768e0f0-f457-5e20-8f55-fbc2e3055294'::uuid, 'Teh Jahe', 'minuman_panas', 6000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('5dbce93c-438d-5d44-8873-058ef842305f'::uuid, 'Teh NR', 'minuman_es', 4000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('38878d84-d586-5857-81e5-206217cf8f3f'::uuid, 'Teh Susu', 'minuman_panas', 5000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;
    INSERT INTO public.menus (id, name, category, price, stock, image_path, is_active, description)
    VALUES ('e7ed44d8-981b-5fd7-a03d-222f6b3b36f9'::uuid, 'Telor', 'mie', 3000.00, 50, NULL, TRUE, NULL)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        stock = EXCLUDED.stock,
        image_path = EXCLUDED.image_path,
        is_active = EXCLUDED.is_active,
        description = EXCLUDED.description;

    -- 2. SEED MENU VARIANTS (54 Variants)
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('4e048985-2c35-5b9e-8709-d9505ed48477'::uuid, '8a9f6bcc-51c6-5732-b34a-ec27a73a698b'::uuid, 'Biasa', 7000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('6163f7d4-8790-582f-bb20-861bccaf9555'::uuid, '0c301bfd-eb8b-5b93-a5ad-92b157506619'::uuid, 'Biasa', 5000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('3f265e20-38bf-5ae8-8db1-813eb717577a'::uuid, '0c301bfd-eb8b-5b93-a5ad-92b157506619'::uuid, 'Jumbo', 7000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('98635db9-933b-5bd6-b5e0-f005d21eec54'::uuid, '189b1575-a643-589d-b0c8-a0eb1438703c'::uuid, 'Cangkir', 5000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('977a3abd-576f-5be1-a665-bc6e41fd4abe'::uuid, 'e93cb040-03d8-51af-977d-fa741c621623'::uuid, 'Cangkir', 5000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('25db7b87-da62-581b-bd2e-28d420e3161d'::uuid, 'dcb78aa1-e15b-50ba-8b6c-a1cb76a67a97'::uuid, 'Cangkir', 4000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('3a740e86-74dc-5f5e-834c-12e701d6617f'::uuid, '8a9f6bcc-51c6-5732-b34a-ec27a73a698b'::uuid, 'Jumbo', 9000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('27caba4d-87b6-5ecf-a559-47687b45421e'::uuid, '189b1575-a643-589d-b0c8-a0eb1438703c'::uuid, 'Gelas', 6000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('ab0f6c13-48e0-57bb-85f6-8ce4ddb31e58'::uuid, 'e93cb040-03d8-51af-977d-fa741c621623'::uuid, 'Gelas', 6000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('cd914e64-7c29-5757-bb1a-54ef22ec9038'::uuid, 'dcb78aa1-e15b-50ba-8b6c-a1cb76a67a97'::uuid, 'Gelas', 5000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('8ef7ef5b-b35f-5dfd-bcf5-9efbf6d802fd'::uuid, 'b7a87d2a-250e-58c7-9e6f-9e0aedc4fbcb'::uuid, 'Biasa', 8000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('ae61f14f-3116-5f87-8b46-a9fd82efa2fd'::uuid, 'b7a87d2a-250e-58c7-9e6f-9e0aedc4fbcb'::uuid, 'Jumbo', 10000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('933cdd45-6c63-5ce0-a598-c871308152f6'::uuid, 'a8454406-88c9-5f50-8f44-16e8ced955dc'::uuid, 'Biasa', 5000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('6f6393d0-655d-52b2-8a4d-e0f7cf612713'::uuid, 'a8454406-88c9-5f50-8f44-16e8ced955dc'::uuid, 'Jumbo', 7000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('9714098e-dea3-5e6e-bf12-7d0b9d97a85c'::uuid, '4f0ea390-c009-59f0-ada0-2372421b2ba4'::uuid, 'Biasa', 6000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('b7311afa-9afc-5afd-bb2b-6f7c6c788a68'::uuid, '4f0ea390-c009-59f0-ada0-2372421b2ba4'::uuid, 'Jumbo', 8000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('22f78186-c9a6-521a-b925-19931f7f3bbd'::uuid, '5dbce93c-438d-5d44-8873-058ef842305f'::uuid, 'Biasa', 4000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('d3cd6c8e-a139-5bfa-a413-f891c3a5038c'::uuid, '5dbce93c-438d-5d44-8873-058ef842305f'::uuid, 'Jumbo', 5000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('51971374-e3e1-53f8-9f22-194233e25345'::uuid, '74c22786-b3a6-5c0e-a84c-bf53fdd0d418'::uuid, 'Biasa', 7000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('cff0f4e6-b452-56a8-bbaf-7236699fa859'::uuid, '74c22786-b3a6-5c0e-a84c-bf53fdd0d418'::uuid, 'Jumbo', 9000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('fb36f89d-1bf6-51e0-af36-84b79bfc38d5'::uuid, '748ec7a5-5305-5338-8f51-b9840a38cd68'::uuid, 'Biasa', 5000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('0b2760c6-0060-595e-8459-8871e7675883'::uuid, '748ec7a5-5305-5338-8f51-b9840a38cd68'::uuid, 'Jumbo', 7000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('88ffead9-1a0f-5195-ad27-1f52e631d6c2'::uuid, 'd9acec21-8ac3-5487-87c7-41bf61cd2f93'::uuid, 'Biasa', 7000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('8e1d64ae-443f-5b47-b470-f98cf759a306'::uuid, 'd9acec21-8ac3-5487-87c7-41bf61cd2f93'::uuid, 'Jumbo', 9000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('ca46c27b-cbb1-52ae-8a7b-4d4fafd7c9b8'::uuid, '066f6bac-9dc6-50cd-954e-41603dad67bd'::uuid, 'Biasa', 5000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('e6b106d2-f348-5e86-a87f-59d69cb2131b'::uuid, '066f6bac-9dc6-50cd-954e-41603dad67bd'::uuid, 'Jumbo', 7000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('9bd8f48f-27a0-5d8c-9dba-90d683e66827'::uuid, 'dc5f871a-0e3e-5557-9129-d133cc6fbffd'::uuid, 'Biasa', 6000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('2099f8ee-9b15-54a5-ba77-d5fef29787db'::uuid, 'dc5f871a-0e3e-5557-9129-d133cc6fbffd'::uuid, 'Jumbo', 8000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('9c9c7d72-ad07-51d2-a2a4-c96bca065aa1'::uuid, 'ffb56e21-b297-594b-a705-a12ab3e63231'::uuid, 'Biasa', 7000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('4964d9d5-9eac-5eb8-91de-ce76914e117d'::uuid, 'ffb56e21-b297-594b-a705-a12ab3e63231'::uuid, 'Jumbo', 9000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('959a80f1-0018-5e5e-ad57-21ce8b48f433'::uuid, '8ff3b3b9-e286-59af-bc2a-9776f1e60a9e'::uuid, 'Biasa', 7000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('937b2a4d-7e4d-5add-9b7c-955442431875'::uuid, '8ff3b3b9-e286-59af-bc2a-9776f1e60a9e'::uuid, 'Jumbo', 9000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('ebf9bd01-d771-5d3e-871d-67173afa0efc'::uuid, '9018e9ba-95d3-5789-ba12-fcd2bb869e84'::uuid, 'Biasa', 6000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('8aa39bc3-1b0c-5d26-928b-47346c6c807f'::uuid, '9018e9ba-95d3-5789-ba12-fcd2bb869e84'::uuid, 'Jumbo', 8000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('a95879f0-6a5f-5434-8cc6-814921aa3180'::uuid, 'd07b0d3e-640d-59be-8c90-19d87a75a79a'::uuid, 'Biasa', 6000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('28368634-ca1b-5dba-a9d1-95d16753c44e'::uuid, 'd07b0d3e-640d-59be-8c90-19d87a75a79a'::uuid, 'Jumbo', 8000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('b0f17667-1b5b-5706-9e76-04f78a68c97e'::uuid, '9939143a-00ad-5dac-ae5b-236df379ac53'::uuid, 'Biasa', 6000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('78e6c1d0-5670-5332-975d-c6c13c4abd40'::uuid, '9939143a-00ad-5dac-ae5b-236df379ac53'::uuid, 'Jumbo', 8000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('32f4dc58-bd50-5f83-b980-353665456166'::uuid, 'c514a1c1-f06a-5e8c-b5f4-e45ecf339585'::uuid, 'Biasa', 7000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('329cbc5e-241c-58e7-9a81-a88c4ffbb0f5'::uuid, 'c514a1c1-f06a-5e8c-b5f4-e45ecf339585'::uuid, 'Jumbo', 9000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('a2c6d3b8-1911-5df8-a48b-7244b0872db9'::uuid, '72ae0bfc-f2e0-5bb5-b79a-05501787aa70'::uuid, 'Biasa', 6000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('550fc2b2-0093-5eaa-b9c8-da000905c020'::uuid, '72ae0bfc-f2e0-5bb5-b79a-05501787aa70'::uuid, 'Jumbo', 8000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('386d4677-0861-524e-9c64-d2bc7dacfbdb'::uuid, '7317332a-67fd-56d9-9ae7-5985e27b9398'::uuid, 'Biasa', 5000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('b50d0ea1-2dd0-53db-901a-90931310ce56'::uuid, '7317332a-67fd-56d9-9ae7-5985e27b9398'::uuid, 'Jumbo', 7000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('39824c91-b4dc-5a1f-965c-eaea98a11d3b'::uuid, 'e10bee41-2d13-512f-86d9-fac8eb97aeb0'::uuid, 'Cangkir', 6000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('c1359e90-1192-52b5-baa7-07e0ce2278fa'::uuid, 'e10bee41-2d13-512f-86d9-fac8eb97aeb0'::uuid, 'Gelas', 7000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('3a3ebb20-55dc-5f4f-8f3e-ed05ea84344a'::uuid, 'cef6cf84-fdd7-528a-973f-330cfbf03c61'::uuid, 'Cangkir', 7000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('51863831-feb5-5321-bc66-c862f1914512'::uuid, 'cef6cf84-fdd7-528a-973f-330cfbf03c61'::uuid, 'Gelas', 8000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('0c16dec8-ee43-5b6b-8334-ef3ac7cd37e5'::uuid, '0e95bcb6-ef0c-57db-b448-afad88d7b477'::uuid, 'Cangkir', 7000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('49030712-4446-5e7b-8b4e-dcaf919bf729'::uuid, '0e95bcb6-ef0c-57db-b448-afad88d7b477'::uuid, 'Gelas', 8000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('03de6597-97c2-5898-8cd5-e857de1046d5'::uuid, '7777ab18-063e-5c2d-a52b-7a024b0592cf'::uuid, 'Cangkir', 7000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('96c9468c-c5da-567b-987d-ea0337b0bc25'::uuid, '7777ab18-063e-5c2d-a52b-7a024b0592cf'::uuid, 'Gelas', 8000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('3e3f992c-c61c-56e6-a265-520ad5bb2c52'::uuid, '9df22561-4db7-51a3-8628-fcc75eb2eb3e'::uuid, 'Cangkir', 6000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;
    INSERT INTO public.menu_variants (id, menu_id, name, price, is_active)
    VALUES ('0618055d-2e6c-50e9-b727-b6fcaa7a8f22'::uuid, '9df22561-4db7-51a3-8628-fcc75eb2eb3e'::uuid, 'Gelas', 7000.00, TRUE)
    ON CONFLICT (id) DO UPDATE SET
        menu_id = EXCLUDED.menu_id,
        name = EXCLUDED.name,
        price = EXCLUDED.price,
        is_active = EXCLUDED.is_active;

    -- 3. POST-SEED VALIDATION
    SELECT count(*) INTO v_menu_count FROM public.menus;
    SELECT count(*) INTO v_variant_count FROM public.menu_variants;

    IF v_menu_count != 60 THEN
        RAISE EXCEPTION 'Seed verification failed: Expected 60 menus, found %', v_menu_count;
    END IF;

    IF v_variant_count != 54 THEN
        RAISE EXCEPTION 'Seed verification failed: Expected 54 variants, found %', v_variant_count;
    END IF;

    RAISE NOTICE 'Seed successful: 60 menus and 54 variants verified.';
END $$;
