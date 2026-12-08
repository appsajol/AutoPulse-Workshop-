-- =========================================================================
-- AUTOPULSE VEHICLE WORKSHOP MANAGEMENT SYSTEM - SUPABASE SCHEMA & SEED
-- =========================================================================
-- Run this script in your Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- It creates all required tables, constraints, triggers, functions, and seed data.
-- =========================================================================

-- Enable pgcrypto for UUID generation if not already active
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. CUSTOMERS TABLE
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    email VARCHAR(255),
    address TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. VEHICLES TABLE
CREATE TABLE IF NOT EXISTS public.vehicles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE,
    registration_no VARCHAR(50) NOT NULL UNIQUE,
    make VARCHAR(100) NOT NULL,
    model VARCHAR(100) NOT NULL,
    year INT NOT NULL,
    chassis_no VARCHAR(100) NOT NULL,
    engine_no VARCHAR(100) NOT NULL,
    color VARCHAR(50),
    fuel_type VARCHAR(30) DEFAULT 'Petrol',
    odometer_reading INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. MECHANICS TABLE
CREATE TABLE IF NOT EXISTS public.mechanics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    specialty VARCHAR(150) NOT NULL,
    phone VARCHAR(50),
    experience_years INT DEFAULT 3,
    status VARCHAR(30) DEFAULT 'available',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. PARTS MASTER / INVENTORY TABLE
CREATE TABLE IF NOT EXISTS public.parts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_code VARCHAR(100) NOT NULL UNIQUE,
    description TEXT NOT NULL,
    category VARCHAR(100) NOT NULL,
    bin_location VARCHAR(50) NOT NULL,
    unit_of_measure VARCHAR(30) DEFAULT 'Piece',
    min_stock INT DEFAULT 5,
    reorder_level INT DEFAULT 10,
    max_stock INT DEFAULT 100,
    current_stock INT DEFAULT 0 CHECK (current_stock >= 0),
    purchase_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    unit_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. JOB CARDS TABLE
CREATE TABLE IF NOT EXISTS public.job_cards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_card_no VARCHAR(50) NOT NULL UNIQUE,
    vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE RESTRICT,
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
    assigned_mechanic_id UUID REFERENCES public.mechanics(id) ON DELETE SET NULL,
    date_in TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    date_out TIMESTAMPTZ,
    fuel_level VARCHAR(10) DEFAULT '1/2',
    odometer_in INT NOT NULL DEFAULT 0,
    work_nature VARCHAR(100) NOT NULL,
    system_section VARCHAR(100) NOT NULL,
    customer_complaints JSONB DEFAULT '[]'::jsonb,
    diagnosis_notes TEXT DEFAULT '',
    status VARCHAR(50) DEFAULT 'Open',
    parts_total NUMERIC(10, 2) DEFAULT 0.00,
    labor_total NUMERIC(10, 2) DEFAULT 0.00,
    tax_rate NUMERIC(5, 2) DEFAULT 10.00,
    tax_amount NUMERIC(10, 2) DEFAULT 0.00,
    discount NUMERIC(10, 2) DEFAULT 0.00,
    grand_total NUMERIC(10, 2) DEFAULT 0.00,
    payment_status VARCHAR(50) DEFAULT 'Unpaid',
    payment_method VARCHAR(50),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. JOB CARD LABOR ITEMS TABLE
CREATE TABLE IF NOT EXISTS public.job_card_labor (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_card_id UUID NOT NULL REFERENCES public.job_cards(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    hours NUMERIC(6, 2) NOT NULL DEFAULT 1.0,
    hourly_rate NUMERIC(10, 2) NOT NULL DEFAULT 50.00,
    amount NUMERIC(10, 2) NOT NULL DEFAULT 50.00,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. JOB CARD PARTS ISSUED TABLE
CREATE TABLE IF NOT EXISTS public.job_card_parts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_card_id UUID NOT NULL REFERENCES public.job_cards(id) ON DELETE CASCADE,
    part_id UUID NOT NULL REFERENCES public.parts(id) ON DELETE RESTRICT,
    item_code VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    total_price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    issued_at TIMESTAMPTZ DEFAULT NOW(),
    issued_by VARCHAR(150) DEFAULT 'Workshop Manager'
);

-- 8. STOCK TRANSACTIONS TABLE (Audit log of all inventory changes)
CREATE TABLE IF NOT EXISTS public.stock_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    part_id UUID NOT NULL REFERENCES public.parts(id) ON DELETE CASCADE,
    transaction_type VARCHAR(30) NOT NULL, -- 'ISSUE', 'RECEIVE', 'RETURN', 'ADJUSTMENT'
    job_card_id UUID REFERENCES public.job_cards(id) ON DELETE SET NULL,
    quantity INT NOT NULL,
    previous_stock INT NOT NULL,
    new_stock INT NOT NULL,
    unit_price NUMERIC(10, 2) DEFAULT 0.00,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. WORKSHOP USERS TABLE (Internal staff portal credentials - no public signup)
CREATE TABLE IF NOT EXISTS public.workshop_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(255),
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'Service Advisor',
    status VARCHAR(30) DEFAULT 'active',
    phone VARCHAR(50),
    is_main_admin BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_login TIMESTAMPTZ
);

-- Seed Main Admin Sajol
INSERT INTO public.workshop_users (id, name, username, email, password_hash, role, status, is_main_admin) VALUES
('u1000000-0000-0000-0000-000000000001', 'Sajol', 'Sajol', 'sajol@autopulse.workshop', '990088', 'Admin', 'active', TRUE)
ON CONFLICT (username) DO NOTHING;

-- Indexes for lightning fast lookups
CREATE INDEX IF NOT EXISTS idx_vehicles_registration ON public.vehicles(registration_no);
CREATE INDEX IF NOT EXISTS idx_parts_item_code ON public.parts(item_code);
CREATE INDEX IF NOT EXISTS idx_job_cards_no ON public.job_cards(job_card_no);
CREATE INDEX IF NOT EXISTS idx_job_cards_status ON public.job_cards(status);
CREATE INDEX IF NOT EXISTS idx_job_card_parts_jc ON public.job_card_parts(job_card_id);
CREATE INDEX IF NOT EXISTS idx_job_card_labor_jc ON public.job_card_labor(job_card_id);
CREATE INDEX IF NOT EXISTS idx_stock_trans_part ON public.stock_transactions(part_id);

-- -------------------------------------------------------------------------
-- ATOMIC TRANSACTION STORED FUNCTION: ISSUE PART AND DEDUCT INVENTORY
-- -------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.issue_part_to_job_card(
    p_job_card_id UUID,
    p_part_id UUID,
    p_quantity INT,
    p_issued_by VARCHAR(150) DEFAULT 'Inventory Manager'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_current_stock INT;
    v_unit_price NUMERIC(10,2);
    v_item_code VARCHAR(100);
    v_desc TEXT;
    v_total_price NUMERIC(10,2);
    v_new_stock INT;
    v_issued_id UUID;
    v_job_no VARCHAR(50);
BEGIN
    IF p_quantity <= 0 THEN
        RAISE EXCEPTION 'Issue quantity must be greater than zero';
    END IF;

    -- Lock the part record for update
    SELECT current_stock, unit_price, item_code, description
    INTO v_current_stock, v_unit_price, v_item_code, v_desc
    FROM public.parts
    WHERE id = p_part_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Part not found';
    END IF;

    IF v_current_stock < p_quantity THEN
        RAISE EXCEPTION 'Insufficient stock! Requested % but only % units are available.', p_quantity, v_current_stock;
    END IF;

    SELECT job_card_no INTO v_job_no FROM public.job_cards WHERE id = p_job_card_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Job card not found';
    END IF;

    v_new_stock := v_current_stock - p_quantity;
    v_total_price := v_unit_price * p_quantity;

    -- 1. Deduct stock from parts table
    UPDATE public.parts
    SET current_stock = v_new_stock, updated_at = NOW()
    WHERE id = p_part_id;

    -- 2. Insert into job_card_parts
    INSERT INTO public.job_card_parts (
        job_card_id, part_id, item_code, description, quantity, unit_price, total_price, issued_at, issued_by
    ) VALUES (
        p_job_card_id, p_part_id, v_item_code, v_desc, p_quantity, v_unit_price, v_total_price, NOW(), p_issued_by
    ) RETURNING id INTO v_issued_id;

    -- 3. Record in stock audit log
    INSERT INTO public.stock_transactions (
        part_id, transaction_type, job_card_id, quantity, previous_stock, new_stock, unit_price, notes
    ) VALUES (
        p_part_id, 'ISSUE', p_job_card_id, p_quantity, v_current_stock, v_new_stock, v_unit_price,
        'Issued ' || p_quantity || ' unit(s) to Job Card ' || v_job_no
    );

    -- 4. Recalculate Job Card totals
    PERFORM public.recalculate_job_card_totals(p_job_card_id);

    RETURN jsonb_build_object(
        'success', true,
        'issued_id', v_issued_id,
        'new_stock', v_new_stock,
        'quantity', p_quantity,
        'total_price', v_total_price
    );
END;
$$;

-- Function to recalculate job card totals dynamically
CREATE OR REPLACE FUNCTION public.recalculate_job_card_totals(p_job_card_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_parts_sum NUMERIC(10,2);
    v_labor_sum NUMERIC(10,2);
    v_tax_rate NUMERIC(5,2);
    v_tax_amount NUMERIC(10,2);
    v_discount NUMERIC(10,2);
    v_subtotal NUMERIC(10,2);
    v_grand_total NUMERIC(10,2);
BEGIN
    SELECT COALESCE(SUM(total_price), 0.00) INTO v_parts_sum FROM public.job_card_parts WHERE job_card_id = p_job_card_id;
    SELECT COALESCE(SUM(amount), 0.00) INTO v_labor_sum FROM public.job_card_labor WHERE job_card_id = p_job_card_id;
    
    SELECT tax_rate, discount INTO v_tax_rate, v_discount FROM public.job_cards WHERE id = p_job_card_id;
    IF v_tax_rate IS NULL THEN v_tax_rate := 10.00; END IF;
    IF v_discount IS NULL THEN v_discount := 0.00; END IF;

    v_subtotal := v_parts_sum + v_labor_sum;
    v_tax_amount := ROUND((v_subtotal * (v_tax_rate / 100.0)), 2);
    v_grand_total := GREATEST(0.00, (v_subtotal + v_tax_amount - v_discount));

    UPDATE public.job_cards
    SET parts_total = v_parts_sum,
        labor_total = v_labor_sum,
        tax_amount = v_tax_amount,
        grand_total = v_grand_total,
        updated_at = NOW()
    WHERE id = p_job_card_id;
END;
$$;

-- Enable Row Level Security (RLS) and grant permissive access for workshop app
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mechanics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_card_labor ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_card_parts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_transactions ENABLE ROW LEVEL SECURITY;

-- Permissive workshop policies for prototype and live operations
DO $$
BEGIN
    DROP POLICY IF EXISTS "Workshop unrestricted access customers" ON public.customers;
    CREATE POLICY "Workshop unrestricted access customers" ON public.customers FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Workshop unrestricted access vehicles" ON public.vehicles;
    CREATE POLICY "Workshop unrestricted access vehicles" ON public.vehicles FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Workshop unrestricted access mechanics" ON public.mechanics;
    CREATE POLICY "Workshop unrestricted access mechanics" ON public.mechanics FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Workshop unrestricted access parts" ON public.parts;
    CREATE POLICY "Workshop unrestricted access parts" ON public.parts FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Workshop unrestricted access job_cards" ON public.job_cards;
    CREATE POLICY "Workshop unrestricted access job_cards" ON public.job_cards FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Workshop unrestricted access job_card_labor" ON public.job_card_labor;
    CREATE POLICY "Workshop unrestricted access job_card_labor" ON public.job_card_labor FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Workshop unrestricted access job_card_parts" ON public.job_card_parts;
    CREATE POLICY "Workshop unrestricted access job_card_parts" ON public.job_card_parts FOR ALL USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Workshop unrestricted access stock_transactions" ON public.stock_transactions;
    CREATE POLICY "Workshop unrestricted access stock_transactions" ON public.stock_transactions FOR ALL USING (true) WITH CHECK (true);
END $$;

-- Enable Realtime publication for key tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.parts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.job_cards;
ALTER PUBLICATION supabase_realtime ADD TABLE public.job_card_parts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.stock_transactions;

-- =========================================================================
-- INITIAL PRODUCTION SEED (Single Root Main Administrator)
-- =========================================================================
-- Operational tables (customers, vehicles, mechanics, parts, job_cards)
-- are left completely clean for live production use.

INSERT INTO public.workshop_users (id, name, username, email, password_hash, role, status, phone, is_main_admin) VALUES
('u1000000-0000-0000-0000-000000000001', 'Sajol', 'Sajol', 'sajol@autopulse.workshop', '990088', 'Admin', 'active', '+1 (800) 555-7857', true)
ON CONFLICT (id) DO UPDATE SET password_hash = '990088', role = 'Admin', status = 'active';
