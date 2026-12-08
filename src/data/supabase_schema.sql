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
-- SEED DATA (Realistic Workshop Data)
-- =========================================================================

-- Customers
INSERT INTO public.customers (id, name, phone, email, address) VALUES
('c1000000-0000-0000-0000-000000000001', 'Arthur Morgan', '+1 (555) 234-8901', 'arthur.morgan@frontier.com', '742 Evergreen Terrace, Springfield'),
('c1000000-0000-0000-0000-000000000002', 'Elena Rostova', '+1 (555) 876-5432', 'elena.rostova@metrotransit.org', '1240 Bayview Avenue, Suite 4B, San Francisco, CA'),
('c1000000-0000-0000-0000-000000000003', 'Marcus Vance', '+1 (555) 432-1098', 'marcus.v@apexlogistics.com', '88 Industrial Parkway, Building 2, Oakland, CA'),
('c1000000-0000-0000-0000-000000000004', 'Sarah Chen', '+1 (555) 654-9870', 'sarah.chen@techvalley.io', '310 Palo Alto Dr, Palo Alto, CA'),
('c1000000-0000-0000-0000-000000000005', 'David Rodriguez', '+1 (555) 789-0123', 'david.rodriguez@gmail.com', '55 Sunset Blvd, Los Angeles, CA')
ON CONFLICT (id) DO NOTHING;

-- Vehicles
INSERT INTO public.vehicles (id, customer_id, registration_no, make, model, year, chassis_no, engine_no, color, fuel_type, odometer_reading) VALUES
('v1000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', 'CAL-7X982', 'Toyota', 'RAV4 Hybrid AWD', 2022, 'JTMBFREV9MD082194', 'A25A-FXS-984210', 'Magnetic Gray', 'Hybrid', 42850),
('v1000000-0000-0000-0000-000000000002', 'c1000000-0000-0000-0000-000000000002', 'SF-442-B9', 'Honda', 'Civic Touring 1.5T', 2021, '19XFC1F72ME014921', 'L15B7-340192', 'Sonic Gray Pearl', 'Petrol', 38200),
('v1000000-0000-0000-0000-000000000003', 'c1000000-0000-0000-0000-000000000003', 'OAK-TRK-88', 'Ford', 'F-150 SuperCrew 3.5 EcoBoost', 2020, '1FTFW1E84LFA98231', 'ECO35-871239', 'Oxford White', 'Petrol', 74600),
('v1000000-0000-0000-0000-000000000004', 'c1000000-0000-0000-0000-000000000004', 'EV-592-ZK', 'Tesla', 'Model 3 Long Range', 2023, '5YJ3E1EB9PF781920', '3D1-DUAL-59218', 'Deep Blue Metallic', 'Electric', 19400),
('v1000000-0000-0000-0000-000000000005', 'c1000000-0000-0000-0000-000000000005', 'LA-902-PR', 'BMW', '330i xDrive Sedan', 2019, 'WBA5R1C56KFH29104', 'B48B20O1-91284', 'Mineral White', 'Petrol', 61500)
ON CONFLICT (id) DO NOTHING;

-- Mechanics
INSERT INTO public.mechanics (id, name, specialty, phone, experience_years, status) VALUES
('m1000000-0000-0000-0000-000000000001', 'Hector Morales', 'Master Technician - Powertrain & Hybrid Systems', '+1 (555) 901-2211', 14, 'available'),
('m1000000-0000-0000-0000-000000000002', 'Vikram Patel', 'Brake Systems, Steering & Suspension Specialist', '+1 (555) 901-3322', 9, 'busy'),
('m1000000-0000-0000-0000-000000000003', 'Chloe Sullivan', 'Auto-Electrical, OBD-II Diagnostics & CAN Bus', '+1 (555) 901-4433', 7, 'available'),
('m1000000-0000-0000-0000-000000000004', 'Dmitri Volkov', 'HVAC, Cooling & Climate Control Specialist', '+1 (555) 901-5544', 11, 'available')
ON CONFLICT (id) DO NOTHING;

-- Parts Master
INSERT INTO public.parts (id, item_code, description, category, bin_location, unit_of_measure, min_stock, reorder_level, max_stock, current_stock, purchase_price, unit_price) VALUES
('p1000000-0000-0000-0000-000000000001', 'ENG-OIL-5W30-SYN', 'Mobil 1 Full Synthetic Motor Oil 5W-30 (1 Qt)', 'Filters & Fluids', 'Rack A-01', 'Bottle', 20, 40, 150, 68, 6.20, 12.50),
('p1000000-0000-0000-0000-000000000002', 'FLT-OIL-OEM-TY', 'Genuine Toyota High Efficiency Oil Filter 90915-YZZN1', 'Filters & Fluids', 'Shelf B-03', 'Piece', 10, 20, 80, 24, 4.50, 9.99),
('p1000000-0000-0000-0000-000000000003', 'FLT-AIR-C194', 'Mann-Filter C 24 025 Premium Engine Air Filter', 'Filters & Fluids', 'Shelf B-07', 'Piece', 5, 12, 40, 15, 11.00, 24.50),
('p1000000-0000-0000-0000-000000000004', 'FLT-CAB-BIO', 'Bosch HEPA Cabin Air Air Conditioner Filter 6055C', 'Filters & Fluids', 'Shelf B-09', 'Piece', 6, 12, 50, 18, 9.80, 22.00),
('p1000000-0000-0000-0000-000000000005', 'BRK-PAD-FR-CER', 'Brembo Ceramic Front Brake Pad Set (Low Dust)', 'Braking', 'Bin C-02', 'Set', 4, 8, 30, 3, 38.00, 79.00), -- Low stock alert!
('p1000000-0000-0000-0000-000000000006', 'BRK-PAD-RR-OEM', 'Akebono ProACT Ultra-Premium Rear Ceramic Brake Pads', 'Braking', 'Bin C-05', 'Set', 4, 8, 30, 11, 32.50, 68.00),
('p1000000-0000-0000-0000-000000000007', 'BRK-ROT-FR-VENT', 'Centric Premium Vented High-Carbon Front Rotor (Pair)', 'Braking', 'Heavy Pallet D-1', 'Set', 2, 5, 20, 6, 62.00, 135.00),
('p1000000-0000-0000-0000-000000000008', 'BRK-FLD-DOT4', 'Castrol SRF High Performance DOT 4 Brake Fluid (1L)', 'Filters & Fluids', 'Rack A-05', 'Bottle', 8, 15, 60, 2, 8.50, 18.00), -- Low stock alert!
('p1000000-0000-0000-0000-000000000009', 'SPK-IRID-IX4', 'NGK Laser Iridium Spark Plug #93501 (Pack of 4)', 'Engine', 'Cabinet E-01', 'Set', 5, 10, 40, 14, 22.00, 48.00),
('p1000000-0000-0000-0000-000000000010', 'IGN-COIL-OEM', 'Denso Direct Ignition Coil Pack', 'Electrical', 'Shelf E-04', 'Piece', 4, 8, 30, 9, 34.00, 72.00),
('p1000000-0000-0000-0000-000000000011', 'BLT-SERP-MICRO', 'Continental Elite Multi-V Poly-V Serpentine Belt', 'Engine', 'Pegboard F-02', 'Piece', 3, 6, 25, 8, 14.20, 31.50),
('p1000000-0000-0000-0000-000000000012', 'COOL-OEM-5050', 'Peak OET Extended Life 50/50 Antifreeze/Coolant (1 Gal)', 'Cooling', 'Rack A-08', 'Bottle', 10, 20, 60, 28, 11.50, 23.00),
('p1000000-0000-0000-0000-000000000013', 'WPR-BLD-SIL24', 'Rain-X Silicone Endura Front Wiper Blade 24"', 'Body & Lighting', 'Bin G-01', 'Piece', 8, 15, 50, 22, 12.00, 24.00),
('p1000000-0000-0000-0000-000000000014', 'BAT-AGM-GRP48', 'Optima RedTop AGM 12V Automotive Battery 800 CCA', 'Electrical', 'Battery Stand H', 'Piece', 2, 4, 15, 1, 145.00, 269.00) -- Critical low stock!
ON CONFLICT (id) DO NOTHING;

-- Job Cards
INSERT INTO public.job_cards (
    id, job_card_no, vehicle_id, customer_id, assigned_mechanic_id, date_in, date_out, fuel_level, odometer_in,
    work_nature, system_section, customer_complaints, diagnosis_notes, status,
    parts_total, labor_total, tax_rate, tax_amount, discount, grand_total, payment_status, payment_method
) VALUES
(
    'j1000000-0000-0000-0000-000000000001', 'JC-2026-001',
    'v1000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001',
    'm1000000-0000-0000-0000-000000000001',
    NOW() - INTERVAL '3 days', NULL, '3/4', 42850,
    'Scheduled Maintenance', 'Engine & Powertrain',
    '["40,000 Mile Scheduled Service Interval", "Slight vibration in steering at highway speeds", "Check brake pad thickness"]'::jsonb,
    'Hybrid transaxle fluid is clean. Replaced engine oil & filter. Air filter clean. Front brake pads measured at 6mm (good condition). Wheels balanced.',
    'In Progress',
    72.49, 130.00, 10.00, 20.25, 0.00, 222.74, 'Unpaid', NULL
),
(
    'j1000000-0000-0000-0000-000000000002', 'JC-2026-002',
    'v1000000-0000-0000-0000-000000000002', 'c1000000-0000-0000-0000-000000000002',
    'm1000000-0000-0000-0000-000000000002',
    NOW() - INTERVAL '1 day', NULL, '1/2', 38200,
    'Brake & Suspension', 'Brakes & ABS',
    '["High pitched squeal when applying brakes", "Soft brake pedal feel under emergency stop"]'::jsonb,
    'Confirmed wear sensor contact on front ceramic pads (remaining 1.5mm). Rotors have minor lateral runout, skimming recommended. Brake fluid boiling point reduced to 160C, requires complete flush.',
    'Open',
    97.00, 150.00, 10.00, 24.70, 15.00, 256.70, 'Unpaid', NULL
),
(
    'j1000000-0000-0000-0000-000000000003', 'JC-2026-003',
    'v1000000-0000-0000-0000-000000000003', 'c1000000-0000-0000-0000-000000000003',
    'm1000000-0000-0000-0000-000000000003',
    NOW() - INTERVAL '5 days', NOW() - INTERVAL '1 day', 'F', 74600,
    'Electrical & Diagnostics', 'Electrical & Sensors',
    '["Check Engine Light illuminated (DTC P0301)", "Rough idle when engine warms up", "Hesitation during hard acceleration"]'::jsonb,
    'Scanned ECU and found Cylinder 1 misfire. Swapped coil pack 1 to 2; misfire followed to Cylinder 2. Confirmed failed ignition coil. Replaced coil pack #1 and all 4 spark plugs for balanced ignition performance.',
    'Closed / Invoiced',
    120.00, 140.00, 10.00, 26.00, 0.00, 286.00, 'Paid', 'Credit Card'
)
ON CONFLICT (id) DO NOTHING;

-- Job Card Labor Items
INSERT INTO public.job_card_labor (id, job_card_id, description, hours, hourly_rate, amount) VALUES
('l1000000-0000-0000-0000-000000000001', 'j1000000-0000-0000-0000-000000000001', 'Full Synthetic Oil Change & Filter Replacement Service', 1.0, 65.00, 65.00),
('l1000000-0000-0000-0000-000000000001', 'j1000000-0000-0000-0000-000000000001', '4-Wheel High-Speed Dynamic Balancing & Inspection', 1.0, 65.00, 65.00),
('l1000000-0000-0000-0000-000000000003', 'j1000000-0000-0000-0000-000000000002', 'Front Ceramic Brake Pads Installation & Caliper Guide Lube', 1.5, 70.00, 105.00),
('l1000000-0000-0000-0000-000000000004', 'j1000000-0000-0000-0000-000000000002', 'DOT 4 Brake Hydraulic System Pressure Bleed & Flush', 0.6, 75.00, 45.00),
('l1000000-0000-0000-0000-000000000005', 'j1000000-0000-0000-0000-000000000003', 'Full OBD-II Diagnostics, Live Sensor Stream Scan & Misfire Test', 1.0, 80.00, 80.00),
('l1000000-0000-0000-0000-000000000006', 'j1000000-0000-0000-0000-000000000003', 'Ignition Coil Pack and Laser Iridium Plugs R&R Labor', 0.8, 75.00, 60.00)
ON CONFLICT (id) DO NOTHING;

-- Job Card Parts Issued
INSERT INTO public.job_card_parts (id, job_card_id, part_id, item_code, description, quantity, unit_price, total_price, issued_at, issued_by) VALUES
('jp000000-0000-0000-0000-000000000001', 'j1000000-0000-0000-0000-000000000001', 'p1000000-0000-0000-0000-000000000001', 'ENG-OIL-5W30-SYN', 'Mobil 1 Full Synthetic Motor Oil 5W-30 (1 Qt)', 5, 12.50, 62.50, NOW() - INTERVAL '2 days', 'Hector Morales'),
('jp000000-0000-0000-0000-000000000002', 'j1000000-0000-0000-0000-000000000001', 'p1000000-0000-0000-0000-000000000002', 'FLT-OIL-OEM-TY', 'Genuine Toyota High Efficiency Oil Filter 90915-YZZN1', 1, 9.99, 9.99, NOW() - INTERVAL '2 days', 'Hector Morales'),
('jp000000-0000-0000-0000-000000000003', 'j1000000-0000-0000-0000-000000000002', 'p1000000-0000-0000-0000-000000000005', 'BRK-PAD-FR-CER', 'Brembo Ceramic Front Brake Pad Set (Low Dust)', 1, 79.00, 79.00, NOW() - INTERVAL '1 day', 'Vikram Patel'),
('jp000000-0000-0000-0000-000000000004', 'j1000000-0000-0000-0000-000000000002', 'p1000000-0000-0000-0000-000000000008', 'BRK-FLD-DOT4', 'Castrol SRF High Performance DOT 4 Brake Fluid (1L)', 1, 18.00, 18.00, NOW() - INTERVAL '1 day', 'Vikram Patel'),
('jp000000-0000-0000-0000-000000000005', 'j1000000-0000-0000-0000-000000000003', 'p1000000-0000-0000-0000-000000000010', 'IGN-COIL-OEM', 'Denso Direct Ignition Coil Pack', 1, 72.00, 72.00, NOW() - INTERVAL '4 days', 'Chloe Sullivan'),
('jp000000-0000-0000-0000-000000000006', 'j1000000-0000-0000-0000-000000000003', 'p1000000-0000-0000-0000-000000000009', 'SPK-IRID-IX4', 'NGK Laser Iridium Spark Plug #93501 (Pack of 4)', 1, 48.00, 48.00, NOW() - INTERVAL '4 days', 'Chloe Sullivan')
ON CONFLICT (id) DO NOTHING;
