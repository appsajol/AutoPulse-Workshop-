export type FuelType = 'Petrol' | 'Diesel' | 'Hybrid' | 'Electric' | 'CNG';

export type JobCardStatus = 'Open' | 'In Progress' | 'Waiting for Parts' | 'Work Completed' | 'Closed / Invoiced';

export type WorkNature =
  | 'Scheduled Maintenance'
  | 'Mechanical Repair'
  | 'Electrical & Diagnostics'
  | 'Brake & Suspension'
  | 'HVAC / AC Service'
  | 'Transmission & Clutch'
  | 'Bodywork & Painting'
  | 'Inspection & Tune-up';

export type SystemSection =
  | 'Engine & Powertrain'
  | 'Brakes & ABS'
  | 'Suspension & Steering'
  | 'Electrical & Sensors'
  | 'Cooling & Heating'
  | 'Transmission'
  | 'Exhaust & Emissions'
  | 'Interior & Trim';

export type PartCategory =
  | 'Engine'
  | 'Braking'
  | 'Suspension'
  | 'Electrical'
  | 'Filters & Fluids'
  | 'Transmission'
  | 'Cooling'
  | 'Body & Lighting';

export type StockStatus = 'normal' | 'low' | 'out_of_stock' | 'overstocked';

export type UserRole = 'Admin' | 'Service Advisor' | 'Mechanic' | 'Storekeeper';

export interface WorkshopUser {
  id: string;
  name: string;
  username: string;
  email: string;
  password?: string;
  role: UserRole;
  status: 'active' | 'inactive';
  phone?: string;
  is_main_admin?: boolean;
  created_at: string;
  last_login?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  created_at?: string;
}

export interface Vehicle {
  id: string;
  customer_id: string;
  registration_no: string;
  make: string;
  model: string;
  year: number;
  chassis_no: string;
  engine_no: string;
  color: string;
  fuel_type: FuelType;
  odometer_reading: number;
  customer?: Customer;
  created_at?: string;
}

export interface Mechanic {
  id: string;
  name: string;
  specialty: string;
  phone: string;
  experience_years: number;
  status: 'available' | 'busy' | 'on_leave';
}

export interface Part {
  id: string;
  item_code: string;
  description: string;
  category: PartCategory;
  bin_location: string;
  unit_of_measure: string;
  min_stock: number;
  reorder_level: number;
  max_stock: number;
  current_stock: number;
  purchase_price: number;
  unit_price: number; // Selling price
  created_at?: string;
  updated_at?: string;
}

export interface JobCardLaborItem {
  id: string;
  job_card_id: string;
  description: string;
  hours: number;
  hourly_rate: number;
  amount: number;
}

export interface JobCardPartItem {
  id: string;
  job_card_id: string;
  part_id: string;
  item_code: string;
  description: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  issued_at: string;
  issued_by: string;
}

export interface StockTransaction {
  id: string;
  part_id: string;
  part_item_code?: string;
  part_description?: string;
  transaction_type: 'ISSUE' | 'RECEIVE' | 'RETURN' | 'ADJUSTMENT';
  job_card_id: string | null;
  job_card_no?: string;
  quantity: number;
  previous_stock: number;
  new_stock: number;
  unit_price?: number;
  notes: string;
  created_at: string;
}

export interface JobCard {
  id: string;
  job_card_no: string;
  vehicle_id: string;
  customer_id: string;
  assigned_mechanic_id: string | null;
  date_in: string;
  date_out: string | null;
  fuel_level: 'E' | '1/4' | '1/2' | '3/4' | 'F';
  odometer_in: number;
  work_nature: WorkNature;
  system_section: SystemSection;
  customer_complaints: string[];
  diagnosis_notes: string;
  status: JobCardStatus;
  labor_items: JobCardLaborItem[];
  parts_items: JobCardPartItem[];
  parts_total: number;
  labor_total: number;
  tax_rate: number; // percentage, e.g. 10
  tax_amount: number;
  discount: number;
  grand_total: number;
  payment_status: 'Unpaid' | 'Partial' | 'Paid';
  payment_method: 'Cash' | 'Credit Card' | 'Bank Transfer' | 'UPI/Debit' | null;
  created_at: string;
  updated_at: string;

  // Joined relations
  vehicle?: Vehicle;
  customer?: Customer;
  assigned_mechanic?: Mechanic;
}

export interface WorkshopMetrics {
  totalJobCards: number;
  activeJobCards: number;
  completedToday: number;
  totalRevenue: number;
  lowStockItemsCount: number;
  totalPartsInInventory: number;
  inventoryValuation: number;
}
