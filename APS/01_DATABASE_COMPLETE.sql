-- ============================================================================
-- SISTEM KASIR DIGITAL WARUNG KOPI NIKMAT RASA (WARKOP NR POS)
-- CANONICAL DATABASE SCHEMA — 100% SESUAI LAPORAN PDF FINAL
-- ============================================================================
-- Engine     : PostgreSQL 15+ / Supabase (RLS + Auth + Storage)
-- Entitas    : auth.users (auth_users), profiles, menus, menu_variants,
--              transactions, transaction_items, storage buckets
-- Fitur Inti : RBAC (owner/kasir), Katalog Menu + Kategori + Varian + Stok,
--              Transaksi Atomik (tunai/qris + cash_received + change),
--              Audit Transaksi, Rekapitulasi Harian/Mingguan/Bulanan.
-- Catatan    : Tanpa fitur offline-sync & tanpa seed data.
-- ============================================================================

SET check_function_bodies = off;

-- Pastikan ekstensi UUID tersedia (untuk PostgreSQL standar / Supabase)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- CATATAN TABEL auth_users (Tabel 3.10 PDF):
-- Pada Supabase, entitas `auth_users` secara native dikelola oleh skema
-- `auth.users` (memiliki kolom id UUID PK, email VARCHAR(255) UNIQUE,
-- encrypted_password VARCHAR(255), created_at TIMESTAMPTZ) sehingga autentikasi
-- JWT dan fungsi `auth.uid()` bekerja penuh.
--
-- JIKA Anda menjalankan skrip ini di PostgreSQL STANDALONE (NON-Supabase),
-- uncomment blok di bawah ini sebelum menjalankan bagian 1 s.d. 6:
--
-- CREATE SCHEMA IF NOT EXISTS auth;
-- CREATE TABLE IF NOT EXISTS auth.users (
--     id                 UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
--     email              VARCHAR(255) NOT NULL UNIQUE,
--     encrypted_password VARCHAR(255) NOT NULL,
--     created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
-- );
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. CUSTOM ENUMS (Sesuai Tabel 3.11 & Tabel 3.14 PDF)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
    CREATE TYPE public.app_role AS ENUM ('owner', 'kasir');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    CREATE TYPE public.payment_method AS ENUM ('tunai', 'qris');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

GRANT USAGE ON TYPE public.app_role TO authenticated;
GRANT USAGE ON TYPE public.payment_method TO authenticated;

-- ----------------------------------------------------------------------------
-- 2. TABLES & CONSTRAINTS (100% Sesuai ERD Gambar 3.12 & Tabel 3.11–3.16 PDF)
-- ----------------------------------------------------------------------------

-- 2.1 Tabel profiles (Tabel 3.11 PDF)
-- Relasi: auth_users (1) — (1) profiles
CREATE TABLE IF NOT EXISTS public.profiles (
    id           UUID            NOT NULL,
    display_name VARCHAR(100)    NOT NULL DEFAULT '',
    role         public.app_role NOT NULL DEFAULT 'kasir'::public.app_role,
    is_active    BOOLEAN         NOT NULL DEFAULT TRUE,
    CONSTRAINT profiles_pkey PRIMARY KEY (id),
    CONSTRAINT profiles_id_fkey FOREIGN KEY (id)
        REFERENCES auth.users(id) ON DELETE CASCADE
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 2.2 Tabel menus (Tabel 3.12 PDF)
CREATE TABLE IF NOT EXISTS public.menus (
    id          UUID          NOT NULL DEFAULT gen_random_uuid(),
    name        VARCHAR(100)  NOT NULL,
    category    VARCHAR(50)   NOT NULL,
    price       NUMERIC(12,2) NOT NULL,
    stock       INT           NOT NULL DEFAULT 0,
    image_path  VARCHAR(255)  DEFAULT NULL,
    is_active   BOOLEAN       NOT NULL DEFAULT TRUE,
    description TEXT          DEFAULT NULL,
    CONSTRAINT menus_pkey PRIMARY KEY (id),
    CONSTRAINT menus_name_not_empty CHECK (length(btrim(name)) > 0),
    CONSTRAINT menus_category_not_empty CHECK (length(btrim(category)) > 0),
    CONSTRAINT menus_price_check CHECK (price >= 0::NUMERIC),
    CONSTRAINT menus_stock_check CHECK (stock >= 0)
);

ALTER TABLE public.menus ENABLE ROW LEVEL SECURITY;

-- 2.3 Tabel menu_variants (Tabel 3.13 PDF)
-- Relasi: menus (1) — (N) menu_variants
CREATE TABLE IF NOT EXISTS public.menu_variants (
    id        UUID          NOT NULL DEFAULT gen_random_uuid(),
    menu_id   UUID          NOT NULL,
    name      VARCHAR(100)  NOT NULL,
    price     NUMERIC(12,2) NOT NULL,
    is_active BOOLEAN       NOT NULL DEFAULT TRUE,
    CONSTRAINT menu_variants_pkey PRIMARY KEY (id),
    CONSTRAINT menu_variants_menu_id_fkey FOREIGN KEY (menu_id)
        REFERENCES public.menus(id) ON DELETE RESTRICT,
    CONSTRAINT menu_variants_name_not_empty CHECK (length(btrim(name)) > 0),
    CONSTRAINT menu_variants_price_positive CHECK (price > 0::NUMERIC AND price <= 9999999999.99::NUMERIC)
);

ALTER TABLE public.menu_variants ENABLE ROW LEVEL SECURITY;

-- 2.4 Tabel transactions (Tabel 3.14 PDF)
-- Relasi: profiles (1) — (N) transactions
CREATE TABLE IF NOT EXISTS public.transactions (
    id               UUID                  NOT NULL DEFAULT gen_random_uuid(),
    profile_id       UUID                  NOT NULL,
    transaction_code VARCHAR(50)           NOT NULL,
    transaction_time TIMESTAMPTZ           NOT NULL DEFAULT NOW(),
    total_amount     NUMERIC(12,2)         NOT NULL,
    payment_method   public.payment_method NOT NULL,
    cash_received    NUMERIC(12,2)         DEFAULT NULL,
    change           NUMERIC(12,2)         DEFAULT NULL,
    qris_image_path  VARCHAR(255)          DEFAULT NULL,
    CONSTRAINT transactions_pkey PRIMARY KEY (id),
    CONSTRAINT transactions_transaction_code_key UNIQUE (transaction_code),
    CONSTRAINT transactions_profile_id_fkey FOREIGN KEY (profile_id)
        REFERENCES public.profiles(id) ON DELETE RESTRICT,
    CONSTRAINT transactions_code_not_empty CHECK (length(btrim(transaction_code)) > 0),
    CONSTRAINT transactions_total_amount_check CHECK (total_amount >= 0::NUMERIC),
    CONSTRAINT transactions_payment_integrity_check CHECK (
        (
            payment_method = 'qris'::public.payment_method
            AND qris_image_path IS NOT NULL
            AND length(btrim(qris_image_path)) > 0
            AND cash_received IS NULL
            AND change IS NULL
        )
        OR
        (
            payment_method = 'tunai'::public.payment_method
            AND qris_image_path IS NULL
            AND cash_received IS NOT NULL
            AND cash_received >= total_amount
            AND change IS NOT NULL
            AND change = (cash_received - total_amount)
        )
    )
);

ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- 2.5 Tabel transaction_items (Tabel 3.15 PDF)
-- Relasi:
--   transactions (1) — (N) transaction_items
--   menus (1) — (N) transaction_items
--   menu_variants (1) — (N) transaction_items (nullable jika tanpa varian)
CREATE TABLE IF NOT EXISTS public.transaction_items (
    id                    UUID          NOT NULL DEFAULT gen_random_uuid(),
    transaction_id        UUID          NOT NULL,
    menu_id               UUID          NOT NULL,
    variant_id            UUID          DEFAULT NULL,
    menu_name_snapshot    VARCHAR(100)  NOT NULL,
    variant_name_snapshot VARCHAR(100)  DEFAULT NULL,
    unit_price            NUMERIC(12,2) NOT NULL,
    quantity              INT           NOT NULL,
    subtotal              NUMERIC(12,2) GENERATED ALWAYS AS (unit_price * quantity::NUMERIC) STORED,
    notes                 TEXT          DEFAULT NULL,
    CONSTRAINT transaction_items_pkey PRIMARY KEY (id),
    CONSTRAINT transaction_items_transaction_id_fkey FOREIGN KEY (transaction_id)
        REFERENCES public.transactions(id) ON DELETE RESTRICT,
    CONSTRAINT transaction_items_menu_id_fkey FOREIGN KEY (menu_id)
        REFERENCES public.menus(id) ON DELETE RESTRICT,
    CONSTRAINT transaction_items_variant_id_fkey FOREIGN KEY (variant_id)
        REFERENCES public.menu_variants(id) ON DELETE RESTRICT,
    CONSTRAINT transaction_items_menu_snapshot_not_empty CHECK (length(btrim(menu_name_snapshot)) > 0),
    CONSTRAINT transaction_items_unit_price_check CHECK (unit_price >= 0::NUMERIC),
    CONSTRAINT transaction_items_quantity_check CHECK (quantity > 0),
    CONSTRAINT transaction_items_notes_not_blank CHECK (notes IS NULL OR length(btrim(notes)) > 0)
);

ALTER TABLE public.transaction_items ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 3. INDEXES (Optimasi Pencarian, Filter Kategori, Audit & Rekap Laporan)
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_profiles_role_active
    ON public.profiles USING btree (role, is_active);

CREATE INDEX IF NOT EXISTS idx_menus_active
    ON public.menus USING btree (is_active);
CREATE INDEX IF NOT EXISTS idx_menus_category
    ON public.menus USING btree (category);
CREATE INDEX IF NOT EXISTS idx_menus_category_active
    ON public.menus USING btree (category, is_active);

CREATE UNIQUE INDEX IF NOT EXISTS uq_menu_variants_menu_id_lower_name
    ON public.menu_variants USING btree (menu_id, lower(btrim(name)));
CREATE INDEX IF NOT EXISTS idx_menu_variants_menu_id
    ON public.menu_variants USING btree (menu_id);
CREATE INDEX IF NOT EXISTS idx_menu_variants_active
    ON public.menu_variants USING btree (menu_id, is_active);

CREATE INDEX IF NOT EXISTS idx_transactions_profile_id
    ON public.transactions USING btree (profile_id);
CREATE INDEX IF NOT EXISTS idx_transactions_payment_method
    ON public.transactions USING btree (payment_method);
CREATE INDEX IF NOT EXISTS idx_transactions_time
    ON public.transactions USING btree (transaction_time DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_profile_time
    ON public.transactions USING btree (profile_id, transaction_time DESC);

CREATE INDEX IF NOT EXISTS idx_transaction_items_transaction_id
    ON public.transaction_items USING btree (transaction_id);
CREATE INDEX IF NOT EXISTS idx_transaction_items_menu_id
    ON public.transaction_items USING btree (menu_id);
CREATE INDEX IF NOT EXISTS idx_transaction_items_variant_id
    ON public.transaction_items USING btree (variant_id);

-- ----------------------------------------------------------------------------
-- 4. HELPER FUNCTIONS & AUTH TRIGGER (RBAC Owner & Kasir — KF-01)
-- ----------------------------------------------------------------------------

-- 4.1 Mendapatkan peran pengguna yang sedang login dan aktif
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
    SELECT p.role
    FROM public.profiles AS p
    WHERE p.id = (SELECT auth.uid())
      AND p.is_active IS TRUE
    LIMIT 1;
$function$;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated, postgres, service_role;

-- 4.2 Memeriksa apakah pengguna aktif adalah Owner
CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles AS p
        WHERE p.id = (SELECT auth.uid())
          AND p.role = 'owner'::public.app_role
          AND p.is_active IS TRUE
    );
$function$;

REVOKE ALL ON FUNCTION public.is_owner() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_owner() TO authenticated, postgres, service_role;

-- 4.3 Trigger otomatis membuat baris public.profiles saat akun baru terdaftar
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
    INSERT INTO public.profiles (
        id,
        display_name,
        role,
        is_active
    )
    VALUES (
        NEW.id,
        LEFT(
            COALESCE(
                NULLIF(btrim(NEW.raw_user_meta_data ->> 'display_name'), ''),
                SPLIT_PART(COALESCE(NEW.email, ''), '@', 1),
                'Kasir'
            ),
            100
        ),
        'kasir'::public.app_role,
        TRUE
    )
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_auth_user();

-- ----------------------------------------------------------------------------
-- 5. STORED PROCEDURES / RPC (Atomik, Aman & Sesuai KF-02 s.d. KF-05)
-- ----------------------------------------------------------------------------

-- 5.1 RPC: Pengaturan Cepat Stok Fisik +/- (Owner Only — KF-04 / Hierarki 3.3)
CREATE OR REPLACE FUNCTION public.admin_adjust_menu_stock(
    p_menu_id UUID,
    p_delta   INT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
    v_menu RECORD;
BEGIN
    IF public.is_owner() IS NOT TRUE THEN
        RAISE EXCEPTION 'Akses ditolak: Pengaturan stok hanya dapat dilakukan oleh Owner aktif'
            USING ERRCODE = 'WN001';
    END IF;

    IF p_menu_id IS NULL OR p_delta IS NULL THEN
        RAISE EXCEPTION 'menu_id dan nilai perubahan stok (delta) wajib diisi'
            USING ERRCODE = 'WN003';
    END IF;

    SELECT id, name, stock INTO v_menu
    FROM public.menus
    WHERE id = p_menu_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Menu tidak ditemukan' USING ERRCODE = 'WN029';
    END IF;

    IF (v_menu.stock + p_delta) < 0 THEN
        RAISE EXCEPTION 'Stok menu "%" tidak boleh bernilai negatif (Stok saat ini: %)',
            v_menu.name, v_menu.stock USING ERRCODE = 'WN031';
    END IF;

    UPDATE public.menus
    SET stock = stock + p_delta
    WHERE id = p_menu_id
    RETURNING id, name, stock INTO v_menu;

    RETURN jsonb_build_object(
        'success', TRUE,
        'menu_id', v_menu.id,
        'name', v_menu.name,
        'stock', v_menu.stock
    );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_adjust_menu_stock(UUID, INT) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.admin_adjust_menu_stock(UUID, INT) TO authenticated;

-- 5.2 RPC: Kelola Varian Menu (Owner Only — KF-04 / Hierarki 3.4)
CREATE OR REPLACE FUNCTION public.admin_manage_menu_variant(
    p_action     TEXT,
    p_menu_id    UUID,
    p_variant_id UUID          DEFAULT NULL,
    p_name       VARCHAR(100)  DEFAULT NULL,
    p_price      NUMERIC(12,2) DEFAULT NULL,
    p_is_active  BOOLEAN       DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
    v_clean_name VARCHAR(100);
    v_result     RECORD;
BEGIN
    IF public.is_owner() IS NOT TRUE THEN
        RAISE EXCEPTION 'Akses ditolak: Operasi varian hanya untuk Owner aktif'
            USING ERRCODE = 'WN001';
    END IF;

    IF p_menu_id IS NULL THEN
        RAISE EXCEPTION 'menu_id wajib ditentukan' USING ERRCODE = 'WN003';
    END IF;

    -- Kunci menu induk terlebih dahulu untuk mencegah deadlock
    PERFORM 1 FROM public.menus WHERE id = p_menu_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Menu induk tidak ditemukan' USING ERRCODE = 'WN029';
    END IF;

    IF p_action = 'create' THEN
        IF p_variant_id IS NOT NULL THEN
            RAISE EXCEPTION 'Aksi create tidak boleh menyertakan variant_id' USING ERRCODE = 'WN003';
        END IF;

        v_clean_name := NULLIF(btrim(p_name), '');
        IF v_clean_name IS NULL OR length(v_clean_name) > 100 THEN
            RAISE EXCEPTION 'Nama varian wajib diisi (maksimal 100 karakter)' USING ERRCODE = 'WN003';
        END IF;

        IF p_price IS NULL OR p_price <= 0 OR p_price > 9999999999.99 THEN
            RAISE EXCEPTION 'Harga varian harus lebih besar dari 0' USING ERRCODE = 'WN020';
        END IF;

        IF EXISTS (
            SELECT 1 FROM public.menu_variants
            WHERE menu_id = p_menu_id AND lower(btrim(name)) = lower(v_clean_name)
        ) THEN
            RAISE EXCEPTION 'Nama varian "%" sudah ada pada menu ini', v_clean_name
                USING ERRCODE = 'WN028';
        END IF;

        INSERT INTO public.menu_variants (menu_id, name, price, is_active)
        VALUES (p_menu_id, v_clean_name, p_price, COALESCE(p_is_active, TRUE))
        RETURNING * INTO v_result;

        RETURN jsonb_build_object(
            'success', TRUE,
            'action', 'created',
            'variant', row_to_json(v_result)
        );

    ELSIF p_action IN ('update', 'toggle_active', 'delete') THEN
        IF p_variant_id IS NULL THEN
            RAISE EXCEPTION 'variant_id wajib disertakan untuk aksi %', p_action
                USING ERRCODE = 'WN003';
        END IF;

        PERFORM 1 FROM public.menu_variants
        WHERE id = p_variant_id AND menu_id = p_menu_id
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Varian tidak ditemukan pada menu tersebut' USING ERRCODE = 'WN035';
        END IF;

        IF p_action = 'update' THEN
            v_clean_name := NULLIF(btrim(p_name), '');
            IF v_clean_name IS NULL OR length(v_clean_name) > 100 THEN
                RAISE EXCEPTION 'Nama varian wajib diisi (maksimal 100 karakter)' USING ERRCODE = 'WN003';
            END IF;

            IF p_price IS NULL OR p_price <= 0 OR p_price > 9999999999.99 THEN
                RAISE EXCEPTION 'Harga varian harus lebih besar dari 0' USING ERRCODE = 'WN020';
            END IF;

            IF EXISTS (
                SELECT 1 FROM public.menu_variants
                WHERE menu_id = p_menu_id
                  AND lower(btrim(name)) = lower(v_clean_name)
                  AND id <> p_variant_id
            ) THEN
                RAISE EXCEPTION 'Nama varian "%" sudah digunakan varian lain pada menu ini', v_clean_name
                    USING ERRCODE = 'WN028';
            END IF;

            UPDATE public.menu_variants
            SET name = v_clean_name,
                price = p_price,
                is_active = COALESCE(p_is_active, is_active)
            WHERE id = p_variant_id AND menu_id = p_menu_id
            RETURNING * INTO v_result;

            RETURN jsonb_build_object(
                'success', TRUE,
                'action', 'updated',
                'variant', row_to_json(v_result)
            );

        ELSIF p_action = 'toggle_active' THEN
            UPDATE public.menu_variants
            SET is_active = NOT is_active
            WHERE id = p_variant_id AND menu_id = p_menu_id
            RETURNING * INTO v_result;

            RETURN jsonb_build_object(
                'success', TRUE,
                'action', 'toggled',
                'is_active', v_result.is_active
            );

        ELSIF p_action = 'delete' THEN
            IF EXISTS (SELECT 1 FROM public.transaction_items WHERE variant_id = p_variant_id) THEN
                RAISE EXCEPTION 'Varian tidak dapat dihapus karena sudah tercatat pada histori transaksi. Nonaktifkan saja.'
                    USING ERRCODE = 'WN036';
            END IF;

            DELETE FROM public.menu_variants
            WHERE id = p_variant_id AND menu_id = p_menu_id;

            RETURN jsonb_build_object('success', TRUE, 'action', 'deleted');
        END IF;

    ELSE
        RAISE EXCEPTION 'Aksi tidak dikenal: %', p_action USING ERRCODE = 'WN003';
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_manage_menu_variant(TEXT, UUID, UUID, VARCHAR, NUMERIC, BOOLEAN) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.admin_manage_menu_variant(TEXT, UUID, UUID, VARCHAR, NUMERIC, BOOLEAN) TO authenticated;

-- 5.3 RPC: Proses Transaksi POS Atomik (Tunai & QRIS + Potong Stok Otomatis)
-- Sesuai KF-02, KF-03, KF-04, Tabel 3.14, dan Tabel 3.15 PDF
CREATE OR REPLACE FUNCTION public.create_pos_transaction(
    p_payment_method   public.payment_method,
    p_items            JSONB,
    p_cash_received    NUMERIC(12,2) DEFAULT NULL,
    p_qris_image_path  VARCHAR(255)  DEFAULT NULL,
    p_transaction_code VARCHAR(50)   DEFAULT NULL,
    p_transaction_id   UUID          DEFAULT NULL,
    p_transaction_time TIMESTAMPTZ   DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_uid                   UUID := auth.uid();
    v_role                  public.app_role;
    v_tx_id                 UUID;
    v_tx_time               TIMESTAMPTZ;
    v_clean_code            VARCHAR(50);
    v_clean_qris_path       VARCHAR(255);
    v_cash_received         NUMERIC(12,2);
    v_change                NUMERIC(12,2);

    v_lock_menu_ids         UUID[];
    v_lock_variant_ids      UUID[];

    v_elem                  JSONB;
    v_idx                   INT := 0;
    v_raw_menu_id           TEXT;
    v_raw_variant_id        TEXT;
    v_raw_qty               TEXT;
    v_raw_price             TEXT;
    v_raw_notes             TEXT;

    v_item                  JSONB;
    v_menu_id               UUID;
    v_variant_id            UUID;
    v_quantity              INT;
    v_unit_price            NUMERIC(12,2);
    v_expected_price        NUMERIC(12,2);
    v_notes                 TEXT;

    v_menu_record           RECORD;
    v_variant_record        RECORD;
    v_variant_name_snapshot VARCHAR(100);
    v_total_variants        INT;
    v_active_variants       INT;

    v_total                 NUMERIC(12,2) := 0;
    v_req_qty               RECORD;
BEGIN
    -- 1. Validasi Autentikasi & Otorisasi Peran Aktif (Kasir / Owner)
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Pengguna belum terautentikasi' USING ERRCODE = 'WN001';
    END IF;

    SELECT p.role INTO v_role
    FROM public.profiles AS p
    WHERE p.id = v_uid AND p.is_active IS TRUE;

    IF v_role IS NULL OR v_role NOT IN ('kasir'::public.app_role, 'owner'::public.app_role) THEN
        RAISE EXCEPTION 'Akses transaksi ditolak: Akun tidak aktif atau tidak memiliki izin POS'
            USING ERRCODE = 'WN002';
    END IF;

    -- 2. Validasi Identitas & Waktu Transaksi
    v_tx_id   := COALESCE(p_transaction_id, gen_random_uuid());
    v_tx_time := COALESCE(p_transaction_time, NOW());

    IF v_tx_time > (NOW() + INTERVAL '15 minutes') THEN
        RAISE EXCEPTION 'Waktu transaksi tidak valid (berada di masa depan)' USING ERRCODE = 'WN008';
    END IF;

    v_clean_code := NULLIF(btrim(p_transaction_code), '');
    IF v_clean_code IS NULL THEN
        v_clean_code := 'TRX-'
            || to_char(timezone('Asia/Jakarta', v_tx_time), 'YYYYMMDDHH24MISS')
            || '-'
            || upper(substr(replace(v_tx_id::TEXT, '-', ''), 1, 4));
    END IF;

    IF length(v_clean_code) > 50 OR v_clean_code !~ '^[A-Za-z0-9_-]+$' THEN
        RAISE EXCEPTION 'Format kode transaksi tidak valid (maks 50 karakter: huruf, angka, -, _)'
            USING ERRCODE = 'WN005';
    END IF;

    IF p_payment_method IS NULL THEN
        RAISE EXCEPTION 'Metode pembayaran (tunai/qris) wajib ditentukan' USING ERRCODE = 'WN006';
    END IF;

    -- 3. Validasi Parameter Pembayaran (Tunai vs QRIS)
    v_clean_qris_path := NULLIF(btrim(p_qris_image_path), '');

    IF p_payment_method = 'qris'::public.payment_method THEN
        IF v_clean_qris_path IS NULL THEN
            RAISE EXCEPTION 'Foto bukti transfer QRIS wajib diunggah' USING ERRCODE = 'WN009';
        END IF;

        IF p_cash_received IS NOT NULL THEN
            RAISE EXCEPTION 'Pembayaran QRIS tidak boleh menyertakan nominal uang tunai'
                USING ERRCODE = 'WN013';
        END IF;

        IF v_clean_qris_path !~* ('^' || v_uid::TEXT || '/[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp)$') THEN
            RAISE EXCEPTION 'Format path bukti QRIS tidak valid atau berada di luar folder kasir'
                USING ERRCODE = 'WN011';
        END IF;

        IF NOT EXISTS (
            SELECT 1 FROM storage.objects
            WHERE bucket_id = 'qris-proofs' AND name = v_clean_qris_path
        ) THEN
            RAISE EXCEPTION 'Berkas bukti transfer QRIS tidak ditemukan di storage'
                USING ERRCODE = 'WN012';
        END IF;
    ELSE
        -- Metode Tunai
        IF v_clean_qris_path IS NOT NULL THEN
            RAISE EXCEPTION 'Pembayaran tunai tidak boleh menyertakan bukti transfer QRIS'
                USING ERRCODE = 'WN013';
        END IF;

        IF p_cash_received IS NULL OR p_cash_received < 0 THEN
            RAISE EXCEPTION 'Nominal uang tunai yang diterima (cash_received) wajib diisi'
                USING ERRCODE = 'WN013';
        END IF;
    END IF;

    -- 4. Pre-Validasi Array Item Pesanan
    IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
        RAISE EXCEPTION 'Daftar item transaksi tidak boleh kosong' USING ERRCODE = 'WN014';
    END IF;

    IF jsonb_array_length(p_items) > 100 THEN
        RAISE EXCEPTION 'Jumlah baris item melampaui batas maksimum 100 item per transaksi'
            USING ERRCODE = 'WN015';
    END IF;

    FOR v_elem IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_idx := v_idx + 1;
        IF jsonb_typeof(v_elem) <> 'object' THEN
            RAISE EXCEPTION 'Item ke-% harus berupa JSON Object valid', v_idx USING ERRCODE = 'WN016';
        END IF;

        v_raw_menu_id    := v_elem->>'menu_id';
        v_raw_variant_id := v_elem->>'variant_id';
        v_raw_qty        := v_elem->>'quantity';
        v_raw_price      := v_elem->>'unit_price';
        v_raw_notes      := v_elem->>'notes';

        IF v_raw_menu_id IS NULL
           OR v_raw_menu_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
            RAISE EXCEPTION 'Item ke-%: menu_id harus berformat UUID valid', v_idx
                USING ERRCODE = 'WN017';
        END IF;

        IF v_raw_variant_id IS NOT NULL AND btrim(v_raw_variant_id) <> '' THEN
            IF v_raw_variant_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
                RAISE EXCEPTION 'Item ke-%: variant_id harus berformat UUID valid', v_idx
                    USING ERRCODE = 'WN018';
            END IF;
        END IF;

        IF v_raw_qty IS NULL OR v_raw_qty !~ '^[1-9][0-9]{0,2}$' THEN
            RAISE EXCEPTION 'Item ke-%: quantity harus bilangan bulat antara 1 s.d. 999', v_idx
                USING ERRCODE = 'WN019';
        END IF;

        IF v_raw_price IS NOT NULL AND v_raw_price !~ '^[0-9]{1,10}(\.[0-9]{1,2})?$' THEN
            RAISE EXCEPTION 'Item ke-%: unit_price harus nominal numerik valid', v_idx
                USING ERRCODE = 'WN020';
        END IF;

        IF v_raw_notes IS NOT NULL AND length(v_raw_notes) > 0 AND length(btrim(v_raw_notes)) = 0 THEN
            RAISE EXCEPTION 'Item ke-%: catatan pesanan tidak boleh hanya berisi spasi kosong', v_idx
                USING ERRCODE = 'WN021';
        END IF;
    END LOOP;

    -- 5. Anti-Duplikasi Item Identik di Keranjang (menu_id, variant_id, notes)
    IF EXISTS (
        SELECT 1
        FROM (
            SELECT
                (elem->>'menu_id')::UUID AS m_id,
                NULLIF(btrim(elem->>'variant_id'), '')::UUID AS v_id,
                NULLIF(btrim(elem->>'notes'), '') AS n_text
            FROM jsonb_array_elements(p_items) AS elem
            GROUP BY 1, 2, 3
            HAVING COUNT(*) > 1
        ) dups
    ) THEN
        RAISE EXCEPTION 'Duplikasi item terdeteksi: Gabungkan kuantitas untuk menu, varian, dan catatan yang sama'
            USING ERRCODE = 'WN028';
    END IF;

    -- 6. Cek Unik ID & Kode Transaksi
    IF EXISTS (SELECT 1 FROM public.transactions WHERE id = v_tx_id) THEN
        RAISE EXCEPTION 'Transaksi dengan ID tersebut sudah tercatat' USING ERRCODE = 'WN022';
    END IF;

    IF EXISTS (SELECT 1 FROM public.transactions WHERE transaction_code = v_clean_code) THEN
        RAISE EXCEPTION 'Kode transaksi % sudah digunakan', v_clean_code USING ERRCODE = 'WN027';
    END IF;

    -- 7. Row-Level Locking Deterministik (Menus ASC -> Menu Variants ASC)
    SELECT ARRAY_AGG(DISTINCT (elem->>'menu_id')::UUID ORDER BY (elem->>'menu_id')::UUID ASC)
    INTO v_lock_menu_ids
    FROM jsonb_array_elements(p_items) AS elem;

    PERFORM 1
    FROM public.menus
    WHERE id = ANY(v_lock_menu_ids)
    ORDER BY id ASC
    FOR UPDATE;

    SELECT ARRAY_AGG(DISTINCT NULLIF(btrim(elem->>'variant_id'), '')::UUID
                     ORDER BY NULLIF(btrim(elem->>'variant_id'), '')::UUID ASC)
    INTO v_lock_variant_ids
    FROM jsonb_array_elements(p_items) AS elem
    WHERE NULLIF(btrim(elem->>'variant_id'), '') IS NOT NULL;

    IF v_lock_variant_ids IS NOT NULL AND array_length(v_lock_variant_ids, 1) > 0 THEN
        PERFORM 1
        FROM public.menu_variants
        WHERE id = ANY(v_lock_variant_ids)
        ORDER BY id ASC
        FOR UPDATE;
    END IF;

    -- 8. Validasi Ketersediaan Menu & Kecukupan Stok Terkonsolidasi
    FOR v_req_qty IN
        SELECT (elem->>'menu_id')::UUID AS menu_id, SUM((elem->>'quantity')::INT) AS total_qty
        FROM jsonb_array_elements(p_items) AS elem
        GROUP BY (elem->>'menu_id')::UUID
    LOOP
        SELECT name, stock, is_active INTO v_menu_record
        FROM public.menus WHERE id = v_req_qty.menu_id;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Menu dengan ID % tidak ditemukan', v_req_qty.menu_id
                USING ERRCODE = 'WN029';
        END IF;

        IF v_menu_record.is_active IS NOT TRUE THEN
            RAISE EXCEPTION 'Menu "%" sedang nonaktif dan tidak dapat dipesan', v_menu_record.name
                USING ERRCODE = 'WN030';
        END IF;

        IF v_menu_record.stock < v_req_qty.total_qty THEN
            RAISE EXCEPTION 'Stok tidak mencukupi untuk menu "%" (Tersedia: %, Diminta: %)',
                v_menu_record.name, v_menu_record.stock, v_req_qty.total_qty
                USING ERRCODE = 'WN031';
        END IF;
    END LOOP;

    -- 9. Validasi Varian, Harga Master & Kalkulasi Total Tagihan
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_menu_id    := (v_item->>'menu_id')::UUID;
        v_variant_id := NULLIF(btrim(v_item->>'variant_id'), '')::UUID;
        v_quantity   := (v_item->>'quantity')::INT;

        SELECT name, price INTO v_menu_record
        FROM public.menus WHERE id = v_menu_id;

        SELECT COUNT(*), COUNT(*) FILTER (WHERE is_active IS TRUE)
        INTO v_total_variants, v_active_variants
        FROM public.menu_variants WHERE menu_id = v_menu_id;

        IF v_total_variants = 0 THEN
            IF v_variant_id IS NOT NULL THEN
                RAISE EXCEPTION 'Menu "%" tidak memiliki varian', v_menu_record.name
                    USING ERRCODE = 'WN032';
            END IF;
            v_expected_price := v_menu_record.price;

        ELSIF v_total_variants > 0 AND v_active_variants = 0 THEN
            RAISE EXCEPTION 'Seluruh varian pada menu "%" sedang nonaktif', v_menu_record.name
                USING ERRCODE = 'WN033';

        ELSE
            IF v_variant_id IS NULL THEN
                RAISE EXCEPTION 'Menu "%" wajib memilih salah satu varian', v_menu_record.name
                    USING ERRCODE = 'WN034';
            END IF;

            SELECT * INTO v_variant_record
            FROM public.menu_variants
            WHERE id = v_variant_id AND menu_id = v_menu_id;

            IF NOT FOUND THEN
                RAISE EXCEPTION 'Varian tidak valid untuk menu "%"', v_menu_record.name
                    USING ERRCODE = 'WN035';
            END IF;

            IF v_variant_record.is_active IS NOT TRUE THEN
                RAISE EXCEPTION 'Varian "%" pada menu "%" sedang nonaktif',
                    v_variant_record.name, v_menu_record.name USING ERRCODE = 'WN036';
            END IF;

            v_expected_price := v_variant_record.price;
        END IF;

        -- Jika client mengirim unit_price, pastikan cocok dengan harga master server
        IF v_item->>'unit_price' IS NOT NULL THEN
            v_unit_price := (v_item->>'unit_price')::NUMERIC(12,2);
            IF v_unit_price <> v_expected_price THEN
                RAISE EXCEPTION 'Harga item "%" (Rp %) tidak sesuai dengan harga master (Rp %)',
                    v_menu_record.name, v_unit_price, v_expected_price USING ERRCODE = 'WN037';
            END IF;
        ELSE
            v_unit_price := v_expected_price;
        END IF;

        IF (v_total + (v_unit_price * v_quantity)) > 9999999999.99::NUMERIC THEN
            RAISE EXCEPTION 'Total transaksi melebihi batas maksimum nominal' USING ERRCODE = 'WN038';
        END IF;

        v_total := v_total + (v_unit_price * v_quantity);
    END LOOP;

    -- 10. Hitung Kembalian Otomatis untuk Pembayaran Tunai (KF-02 & KF-03)
    IF p_payment_method = 'tunai'::public.payment_method THEN
        IF p_cash_received < v_total THEN
            RAISE EXCEPTION 'Uang tunai diterima (Rp %) kurang dari total tagihan (Rp %)',
                p_cash_received, v_total USING ERRCODE = 'WN039';
        END IF;
        v_cash_received := p_cash_received;
        v_change        := p_cash_received - v_total;
    ELSE
        v_cash_received := NULL;
        v_change        := NULL;
    END IF;

    -- 11. Pengurangan Stok Otomatis Atomik (KF-04)
    FOR v_req_qty IN
        SELECT (elem->>'menu_id')::UUID AS menu_id, SUM((elem->>'quantity')::INT) AS total_qty
        FROM jsonb_array_elements(p_items) AS elem
        GROUP BY (elem->>'menu_id')::UUID
    LOOP
        UPDATE public.menus
        SET stock = stock - v_req_qty.total_qty
        WHERE id = v_req_qty.menu_id;
    END LOOP;

    -- 12. Simpan Header Transaksi (Tabel 3.14)
    INSERT INTO public.transactions (
        id,
        profile_id,
        transaction_code,
        transaction_time,
        total_amount,
        payment_method,
        cash_received,
        change,
        qris_image_path
    ) VALUES (
        v_tx_id,
        v_uid,
        v_clean_code,
        v_tx_time,
        v_total,
        p_payment_method,
        v_cash_received,
        v_change,
        v_clean_qris_path
    );

    -- 13. Simpan Rincian Item & Snapshot Historis (Tabel 3.15)
    -- Kolom subtotal otomatis dihitung oleh PostgreSQL (GENERATED ALWAYS STORED)
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_menu_id    := (v_item->>'menu_id')::UUID;
        v_variant_id := NULLIF(btrim(v_item->>'variant_id'), '')::UUID;
        v_quantity   := (v_item->>'quantity')::INT;
        v_notes      := NULLIF(btrim(v_item->>'notes'), '');

        SELECT name, price INTO v_menu_record FROM public.menus WHERE id = v_menu_id;

        IF v_variant_id IS NOT NULL THEN
            SELECT name, price INTO v_variant_record
            FROM public.menu_variants WHERE id = v_variant_id;
            v_variant_name_snapshot := v_variant_record.name;
            v_unit_price            := v_variant_record.price;
        ELSE
            v_variant_name_snapshot := NULL;
            v_unit_price            := v_menu_record.price;
        END IF;

        INSERT INTO public.transaction_items (
            transaction_id,
            menu_id,
            variant_id,
            menu_name_snapshot,
            variant_name_snapshot,
            unit_price,
            quantity,
            notes
        ) VALUES (
            v_tx_id,
            v_menu_id,
            v_variant_id,
            v_menu_record.name,
            v_variant_name_snapshot,
            v_unit_price,
            v_quantity,
            v_notes
        );
    END LOOP;

    RETURN jsonb_build_object(
        'success', TRUE,
        'transaction_id', v_tx_id,
        'transaction_code', v_clean_code,
        'transaction_time', v_tx_time,
        'total_amount', v_total,
        'payment_method', p_payment_method,
        'cash_received', v_cash_received,
        'change', v_change,
        'qris_image_path', v_clean_qris_path
    );
END;
$function$;

REVOKE ALL ON FUNCTION public.create_pos_transaction(
    public.payment_method, JSONB, NUMERIC, VARCHAR, VARCHAR, UUID, TIMESTAMPTZ
) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.create_pos_transaction(
    public.payment_method, JSONB, NUMERIC, VARCHAR, VARCHAR, UUID, TIMESTAMPTZ
) TO authenticated;

-- 5.4 RPC: Ringkasan Rekap Penjualan (Harian/Mingguan/Bulanan — KF-05)
-- Menggunakan SECURITY INVOKER agar otomatis mengikuti isolasi RLS:
--   - Owner : melihat rekap global seluruh kasir
--   - Kasir : hanya melihat rekap transaksi pribadi
CREATE OR REPLACE FUNCTION public.get_sales_recap(
    p_start_time TIMESTAMPTZ,
    p_end_time   TIMESTAMPTZ
)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO ''
AS $$
    WITH filtered_tx AS (
        SELECT
            id,
            total_amount,
            payment_method
        FROM public.transactions
        WHERE transaction_time >= p_start_time
          AND transaction_time <= p_end_time
    ),
    tx_summary AS (
        SELECT
            COUNT(*)::INT AS total_transactions,
            COALESCE(SUM(total_amount), 0)::NUMERIC(12,2) AS total_sales,
            COUNT(*) FILTER (WHERE payment_method = 'tunai'::public.payment_method)::INT AS tunai_count,
            COALESCE(SUM(total_amount) FILTER (WHERE payment_method = 'tunai'::public.payment_method), 0)::NUMERIC(12,2) AS tunai_total,
            COUNT(*) FILTER (WHERE payment_method = 'qris'::public.payment_method)::INT AS qris_count,
            COALESCE(SUM(total_amount) FILTER (WHERE payment_method = 'qris'::public.payment_method), 0)::NUMERIC(12,2) AS qris_total,
            COALESCE(ROUND(AVG(total_amount), 2), 0)::NUMERIC(12,2) AS average_per_receipt
        FROM filtered_tx
    ),
    item_summary AS (
        SELECT
            COALESCE(SUM(ti.quantity), 0)::INT AS total_items_sold
        FROM public.transaction_items ti
        INNER JOIN filtered_tx ft ON ft.id = ti.transaction_id
    ),
    top_menus AS (
        SELECT
            ti.menu_id,
            ti.menu_name_snapshot AS menu_name,
            SUM(ti.quantity)::INT AS total_qty,
            SUM(ti.subtotal)::NUMERIC(12,2) AS total_revenue
        FROM public.transaction_items ti
        INNER JOIN filtered_tx ft ON ft.id = ti.transaction_id
        GROUP BY ti.menu_id, ti.menu_name_snapshot
        ORDER BY total_qty DESC, total_revenue DESC
        LIMIT 10
    )
    SELECT jsonb_build_object(
        'total_transactions', ts.total_transactions,
        'total_sales', ts.total_sales,
        'tunai_count', ts.tunai_count,
        'tunai_total', ts.tunai_total,
        'qris_count', ts.qris_count,
        'qris_total', ts.qris_total,
        'average_per_receipt', ts.average_per_receipt,
        'total_items_sold', isum.total_items_sold,
        'top_menus', COALESCE((SELECT jsonb_agg(row_to_json(tm)) FROM top_menus tm), '[]'::JSONB)
    )
    FROM tx_summary ts
    CROSS JOIN item_summary isum;
$$;

REVOKE ALL ON FUNCTION public.get_sales_recap(TIMESTAMPTZ, TIMESTAMPTZ) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_sales_recap(TIMESTAMPTZ, TIMESTAMPTZ) TO authenticated;

-- ----------------------------------------------------------------------------
-- 6. TABLE GRANTS & ROW LEVEL SECURITY POLICIES (RBAC — KF-01 & KF-05)
-- ----------------------------------------------------------------------------
REVOKE ALL ON TABLE public.profiles          FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.menus             FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.menu_variants     FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.transactions      FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.transaction_items FROM PUBLIC, anon, authenticated;

-- Hak akses minimum (Principle of Least Privilege)
-- Write pada transactions & transaction_items wajib melalui RPC create_pos_transaction
-- Write pada menu_variants wajib melalui RPC admin_manage_menu_variant
GRANT SELECT                 ON TABLE public.profiles          TO authenticated;
GRANT ALL                    ON TABLE public.profiles          TO service_role;

GRANT SELECT, INSERT, UPDATE ON TABLE public.menus             TO authenticated;
GRANT ALL                    ON TABLE public.menus             TO service_role;

GRANT SELECT                 ON TABLE public.menu_variants     TO authenticated;
GRANT ALL                    ON TABLE public.menu_variants     TO service_role;

GRANT SELECT                 ON TABLE public.transactions      TO authenticated;
GRANT ALL                    ON TABLE public.transactions      TO service_role;

GRANT SELECT                 ON TABLE public.transaction_items TO authenticated;
GRANT ALL                    ON TABLE public.transaction_items TO service_role;

-- 6.1 RLS: public.profiles
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
CREATE POLICY "profiles_select_policy" ON public.profiles
    FOR SELECT
    TO authenticated
    USING ((id = (SELECT auth.uid())) OR public.is_owner());

-- 6.2 RLS: public.menus (Kasir baca menu aktif; Owner kelola penuh)
DROP POLICY IF EXISTS "menus_select_policy" ON public.menus;
CREATE POLICY "menus_select_policy" ON public.menus
    FOR SELECT
    TO authenticated
    USING ((is_active IS TRUE) OR public.is_owner());

DROP POLICY IF EXISTS "menus_insert_owner" ON public.menus;
CREATE POLICY "menus_insert_owner" ON public.menus
    FOR INSERT
    TO authenticated
    WITH CHECK (public.is_owner());

DROP POLICY IF EXISTS "menus_update_owner" ON public.menus;
CREATE POLICY "menus_update_owner" ON public.menus
    FOR UPDATE
    TO authenticated
    USING (public.is_owner())
    WITH CHECK (public.is_owner());

-- 6.3 RLS: public.menu_variants (Kasir baca varian aktif dari menu aktif; Owner baca semua)
DROP POLICY IF EXISTS "menu_variants_select_policy" ON public.menu_variants;
CREATE POLICY "menu_variants_select_policy" ON public.menu_variants
    FOR SELECT
    TO authenticated
    USING (
        (
            is_active IS TRUE
            AND EXISTS (
                SELECT 1 FROM public.menus m
                WHERE m.id = menu_variants.menu_id
                  AND m.is_active IS TRUE
            )
        )
        OR public.is_owner() IS TRUE
    );

-- 6.4 RLS: public.transactions (Isolasi Rekap: Kasir milik pribadi, Owner global)
DROP POLICY IF EXISTS "transactions_select_policy" ON public.transactions;
CREATE POLICY "transactions_select_policy" ON public.transactions
    FOR SELECT
    TO authenticated
    USING ((profile_id = (SELECT auth.uid())) OR public.is_owner());

-- 6.5 RLS: public.transaction_items (Mengikuti isolasi header transactions)
DROP POLICY IF EXISTS "transaction_items_select_policy" ON public.transaction_items;
CREATE POLICY "transaction_items_select_policy" ON public.transaction_items
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.transactions t
            WHERE t.id = transaction_items.transaction_id
              AND ((t.profile_id = (SELECT auth.uid())) OR public.is_owner())
        )
    );

-- ----------------------------------------------------------------------------
-- 7. STORAGE BUCKETS & POLICIES (D6 Storage Gambar — DAD Level 1 & 2)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES
    ('menu-images', 'menu-images', TRUE),
    ('qris-proofs', 'qris-proofs', FALSE)
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public;

-- 7.1 Bucket menu-images (Publik baca, Owner kelola foto katalog)
DROP POLICY IF EXISTS "menu_images_select_public" ON storage.objects;
CREATE POLICY "menu_images_select_public" ON storage.objects
    FOR SELECT
    TO public
    USING (bucket_id = 'menu-images');

DROP POLICY IF EXISTS "menu_images_insert_owner" ON storage.objects;
CREATE POLICY "menu_images_insert_owner" ON storage.objects
    FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'menu-images' AND public.is_owner());

DROP POLICY IF EXISTS "menu_images_update_owner" ON storage.objects;
CREATE POLICY "menu_images_update_owner" ON storage.objects
    FOR UPDATE
    TO authenticated
    USING (bucket_id = 'menu-images' AND public.is_owner())
    WITH CHECK (bucket_id = 'menu-images' AND public.is_owner());

DROP POLICY IF EXISTS "menu_images_delete_owner" ON storage.objects;
CREATE POLICY "menu_images_delete_owner" ON storage.objects
    FOR DELETE
    TO authenticated
    USING (bucket_id = 'menu-images' AND public.is_owner());

-- 7.2 Bucket qris-proofs (Privat: upload di folder UID operator, baca oleh Owner / pengunggah)
DROP POLICY IF EXISTS "qris_insert_pos_policy" ON storage.objects;
CREATE POLICY "qris_insert_pos_policy" ON storage.objects
    FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'qris-proofs'
        AND public.current_user_role() IN ('kasir'::public.app_role, 'owner'::public.app_role)
        AND (storage.foldername(name))[1] = (SELECT auth.uid())::TEXT
    );

DROP POLICY IF EXISTS "qris_select_policy" ON storage.objects;
CREATE POLICY "qris_select_policy" ON storage.objects
    FOR SELECT
    TO authenticated
    USING (
        bucket_id = 'qris-proofs'
        AND (
            public.is_owner()
            OR (storage.foldername(name))[1] = (SELECT auth.uid())::TEXT
        )
    );