import { Customer, Vehicle, Mechanic, Part, JobCard, StockTransaction, WorkshopUser } from '../types/workshop';

// =========================================================================
// PRODUCTION INITIAL DATA (Clean Slate for Live Business Operations)
// =========================================================================

export const INITIAL_CUSTOMERS: Customer[] = [];

export const INITIAL_VEHICLES: Vehicle[] = [];

export const INITIAL_MECHANICS: Mechanic[] = [];

export const INITIAL_PARTS: Part[] = [];

export const INITIAL_JOB_CARDS: JobCard[] = [];

export const INITIAL_STOCK_TRANSACTIONS: StockTransaction[] = [];

// Main Administrator account (Single authorized administrative root)
export const INITIAL_WORKSHOP_USERS: WorkshopUser[] = [
  {
    id: 'u1000000-0000-0000-0000-000000000001',
    name: 'Sajol',
    username: 'Sajol',
    email: 'sajol@autopulse.workshop',
    password: '990088',
    role: 'Admin',
    status: 'active',
    phone: '+1 (800) 555-7857',
    is_main_admin: true,
    created_at: new Date().toISOString(),
    last_login: new Date().toISOString(),
  },
];

// =========================================================================
// OPTIONAL DEMO FIXTURES (Available on-demand via Settings > Data Maintenance)
// =========================================================================

export const DEMO_SAMPLE_CUSTOMERS: Customer[] = [
  {
    id: 'c1000000-0000-0000-0000-000000000001',
    name: 'Arthur Morgan',
    phone: '+1 (555) 234-8901',
    email: 'arthur.morgan@frontier.com',
    address: '742 Evergreen Terrace, Springfield',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
  {
    id: 'c1000000-0000-0000-0000-000000000002',
    name: 'Elena Rostova',
    phone: '+1 (555) 876-5432',
    email: 'elena.rostova@metrotransit.org',
    address: '1240 Bayview Avenue, Suite 4B, San Francisco, CA',
    created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
  },
];

export const DEMO_SAMPLE_VEHICLES: Vehicle[] = [
  {
    id: 'v1000000-0000-0000-0000-000000000001',
    customer_id: 'c1000000-0000-0000-0000-000000000001',
    registration_no: 'CAL-7X982',
    make: 'Toyota',
    model: 'RAV4 Hybrid AWD',
    year: 2022,
    chassis_no: 'JTMBFREV9MD082194',
    engine_no: 'A25A-FXS-984210',
    color: 'Magnetic Gray',
    fuel_type: 'Hybrid',
    odometer_reading: 42850,
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
  {
    id: 'v1000000-0000-0000-0000-000000000002',
    customer_id: 'c1000000-0000-0000-0000-000000000002',
    registration_no: 'SF-442-B9',
    make: 'Honda',
    model: 'Civic Touring 1.5T',
    year: 2021,
    chassis_no: '19XFC1F72ME014921',
    engine_no: 'L15B7-340192',
    color: 'Sonic Gray Pearl',
    fuel_type: 'Petrol',
    odometer_reading: 38200,
    created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
  },
];

export const DEMO_SAMPLE_MECHANICS: Mechanic[] = [
  {
    id: 'm1000000-0000-0000-0000-000000000001',
    name: 'Hector Morales',
    specialty: 'Master Technician - Powertrain & Hybrid Systems',
    phone: '+1 (555) 901-2211',
    experience_years: 14,
    status: 'available',
  },
  {
    id: 'm1000000-0000-0000-0000-000000000002',
    name: 'Vikram Patel',
    specialty: 'Brake Systems, Steering & Suspension Specialist',
    phone: '+1 (555) 901-3322',
    experience_years: 9,
    status: 'available',
  },
];

export const DEMO_SAMPLE_PARTS: Part[] = [
  {
    id: 'p1000000-0000-0000-0000-000000000001',
    item_code: 'ENG-OIL-5W30-SYN',
    description: 'Mobil 1 Full Synthetic Motor Oil 5W-30 (1 Qt)',
    category: 'Filters & Fluids',
    bin_location: 'Rack A-01',
    unit_of_measure: 'Bottle',
    min_stock: 20,
    reorder_level: 40,
    max_stock: 150,
    current_stock: 68,
    purchase_price: 6.2,
    unit_price: 12.5,
  },
  {
    id: 'p1000000-0000-0000-0000-000000000002',
    item_code: 'FLT-OIL-OEM-TY',
    description: 'Genuine Toyota High Efficiency Oil Filter 90915-YZZN1',
    category: 'Filters & Fluids',
    bin_location: 'Shelf B-03',
    unit_of_measure: 'Piece',
    min_stock: 10,
    reorder_level: 20,
    max_stock: 80,
    current_stock: 24,
    purchase_price: 4.5,
    unit_price: 9.99,
  },
  {
    id: 'p1000000-0000-0000-0000-000000000005',
    item_code: 'BRK-PAD-FR-CER',
    description: 'Brembo Ceramic Front Brake Pad Set (Low Dust)',
    category: 'Braking',
    bin_location: 'Bin C-02',
    unit_of_measure: 'Set',
    min_stock: 4,
    reorder_level: 8,
    max_stock: 30,
    current_stock: 3,
    purchase_price: 38.0,
    unit_price: 79.0,
  },
];
