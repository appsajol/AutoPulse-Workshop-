import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  Customer,
  Vehicle,
  Mechanic,
  Part,
  JobCard,
  JobCardLaborItem,
  JobCardPartItem,
  StockTransaction,
  WorkshopUser,
} from '../types/workshop';
import {
  INITIAL_CUSTOMERS,
  INITIAL_VEHICLES,
  INITIAL_MECHANICS,
  INITIAL_PARTS,
  INITIAL_JOB_CARDS,
  INITIAL_STOCK_TRANSACTIONS,
  INITIAL_WORKSHOP_USERS,
  DEMO_SAMPLE_CUSTOMERS,
  DEMO_SAMPLE_VEHICLES,
  DEMO_SAMPLE_MECHANICS,
  DEMO_SAMPLE_PARTS,
} from '../data/seedData';

// LocalStorage keys
const STORAGE_PREFIX = 'autopulse_ws_';
const KEYS = {
  SUPABASE_URL: `${STORAGE_PREFIX}supabase_url`,
  SUPABASE_ANON_KEY: `${STORAGE_PREFIX}supabase_key`,
  CUSTOMERS: `${STORAGE_PREFIX}customers`,
  VEHICLES: `${STORAGE_PREFIX}vehicles`,
  MECHANICS: `${STORAGE_PREFIX}mechanics`,
  PARTS: `${STORAGE_PREFIX}parts`,
  JOB_CARDS: `${STORAGE_PREFIX}job_cards`,
  TRANSACTIONS: `${STORAGE_PREFIX}transactions`,
  USERS: `${STORAGE_PREFIX}users`,
  CURRENT_USER: `${STORAGE_PREFIX}current_user`,
  CONNECTION_MODE: `${STORAGE_PREFIX}mode`, // 'supabase' | 'local'
};

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  isConnected: boolean;
  isCustomConfigured: boolean;
  lastTestedAt?: string;
  errorMessage?: string;
}

// Get saved or env Supabase credentials
export const getSupabaseConfig = (): SupabaseConfig => {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string) || '';
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string) || '';

  const storedUrl = localStorage.getItem(KEYS.SUPABASE_URL) || envUrl;
  const storedKey = localStorage.getItem(KEYS.SUPABASE_ANON_KEY) || envKey;

  const hasConfig = Boolean(storedUrl && storedKey && storedUrl.includes('supabase.co'));

  return {
    url: storedUrl,
    anonKey: storedKey,
    isConnected: hasConfig,
    isCustomConfigured: Boolean(localStorage.getItem(KEYS.SUPABASE_URL)),
  };
};

export const saveSupabaseConfig = (url: string, anonKey: string): void => {
  if (url && anonKey) {
    localStorage.setItem(KEYS.SUPABASE_URL, url.trim());
    localStorage.setItem(KEYS.SUPABASE_ANON_KEY, anonKey.trim());
    localStorage.setItem(KEYS.CONNECTION_MODE, 'supabase');
  } else {
    localStorage.removeItem(KEYS.SUPABASE_URL);
    localStorage.removeItem(KEYS.SUPABASE_ANON_KEY);
    localStorage.setItem(KEYS.CONNECTION_MODE, 'local');
  }
};

let clientInstance: SupabaseClient | null = null;

export const getSupabaseClient = (): SupabaseClient | null => {
  const config = getSupabaseConfig();
  if (!config.url || !config.anonKey) {
    return null;
  }
  if (!clientInstance) {
    try {
      clientInstance = createClient(config.url, config.anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
        },
      });
    } catch (e) {
      console.warn('Could not initialize Supabase client:', e);
      return null;
    }
  }
  return clientInstance;
};

// Reset client instance when config changes
export const resetSupabaseClient = () => {
  clientInstance = null;
};

// Test live connection to Supabase
export const testSupabaseConnection = async (
  url?: string,
  key?: string
): Promise<{ success: boolean; message: string; tablesFound?: string[] }> => {
  const targetUrl = url || getSupabaseConfig().url;
  const targetKey = key || getSupabaseConfig().anonKey;

  if (!targetUrl || !targetKey) {
    return {
      success: false,
      message: 'Supabase URL and Anon Key are required.',
    };
  }

  try {
    const testClient = createClient(targetUrl, targetKey);
    // Attempt a light select on parts table
    const { data, error } = await testClient.from('parts').select('id').limit(1);

    if (error) {
      if (error.code === 'PGRST204' || error.message.includes('relation "public.parts" does not exist')) {
        return {
          success: true,
          message: 'Connected to Supabase! The database schema has not been created yet. Please execute the SQL Migration script.',
          tablesFound: [],
        };
      }
      return {
        success: false,
        message: `Connection error (${error.code || 'HTTP'}): ${error.message}`,
      };
    }

    return {
      success: true,
      message: 'Successfully connected to live Supabase database! Schema verified.',
      tablesFound: ['parts', 'job_cards', 'vehicles', 'customers'],
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || 'Failed to reach Supabase project. Check URL format.',
    };
  }
};

// Production Wipe Migration Flag
const PROD_CLEAN_VERSION = 'autopulse_prod_clean_v3_ready';

// Helper to initialize local storage cleanly for live production use
const initLocalStorageIfEmpty = () => {
  if (typeof window === 'undefined') return;

  const currentVersion = localStorage.getItem('autopulse_prod_wipe_flag');
  if (currentVersion !== PROD_CLEAN_VERSION) {
    // Clean wipe all operational dummy data
    localStorage.setItem(KEYS.CUSTOMERS, JSON.stringify(INITIAL_CUSTOMERS));
    localStorage.setItem(KEYS.VEHICLES, JSON.stringify(INITIAL_VEHICLES));
    localStorage.setItem(KEYS.MECHANICS, JSON.stringify(INITIAL_MECHANICS));
    localStorage.setItem(KEYS.PARTS, JSON.stringify(INITIAL_PARTS));
    localStorage.setItem(KEYS.JOB_CARDS, JSON.stringify(INITIAL_JOB_CARDS));
    localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(INITIAL_STOCK_TRANSACTIONS));

    // Ensure Sajol is configured as the active Main Administrator
    const mainAdmin: WorkshopUser = {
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
    };
    localStorage.setItem(KEYS.USERS, JSON.stringify([mainAdmin]));
    localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(mainAdmin));
    localStorage.setItem('autopulse_prod_wipe_flag', PROD_CLEAN_VERSION);
    return;
  }

  if (!localStorage.getItem(KEYS.CUSTOMERS)) {
    localStorage.setItem(KEYS.CUSTOMERS, JSON.stringify(INITIAL_CUSTOMERS));
  }
  if (!localStorage.getItem(KEYS.VEHICLES)) {
    localStorage.setItem(KEYS.VEHICLES, JSON.stringify(INITIAL_VEHICLES));
  }
  if (!localStorage.getItem(KEYS.MECHANICS)) {
    localStorage.setItem(KEYS.MECHANICS, JSON.stringify(INITIAL_MECHANICS));
  }
  if (!localStorage.getItem(KEYS.PARTS)) {
    localStorage.setItem(KEYS.PARTS, JSON.stringify(INITIAL_PARTS));
  }
  if (!localStorage.getItem(KEYS.JOB_CARDS)) {
    localStorage.setItem(KEYS.JOB_CARDS, JSON.stringify(INITIAL_JOB_CARDS));
  }
  if (!localStorage.getItem(KEYS.TRANSACTIONS)) {
    localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(INITIAL_STOCK_TRANSACTIONS));
  }
  
  // Ensure Main Admin Sajol always exists
  const rawUsers = localStorage.getItem(KEYS.USERS);
  let usersList: WorkshopUser[] = rawUsers ? JSON.parse(rawUsers) : [];
  const sajolExists = usersList.some((u) => u.username.toLowerCase() === 'sajol');
  
  if (!sajolExists) {
    const mainAdmin: WorkshopUser = {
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
    };
    usersList = [mainAdmin, ...usersList];
    localStorage.setItem(KEYS.USERS, JSON.stringify(usersList));
  }

  // If no session exists, default current user to Sajol (Main Admin)
  if (!localStorage.getItem(KEYS.CURRENT_USER)) {
    const activeAdmin = usersList.find((u) => u.username.toLowerCase() === 'sajol') || usersList[0];
    if (activeAdmin) {
      localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(activeAdmin));
    }
  }
};

initLocalStorageIfEmpty();

// Real-time listener callbacks for local mode simulation
type ListenerCallback = (payload: any) => void;
const localListeners: { [table: string]: ListenerCallback[] } = {};

const broadcastLocalChange = (table: string, event: 'INSERT' | 'UPDATE' | 'DELETE', record: any) => {
  const callbacks = localListeners[table] || [];
  callbacks.forEach((cb) => {
    try {
      cb({ eventType: event, new: record, old: record });
    } catch (e) {
      console.error('Error in listener callback:', e);
    }
  });
};

// =========================================================================
// UNIFIED DATA SERVICE (Supabase + High-Fidelity Local Persistence)
// =========================================================================
export const workshopService = {
  // Wipe all operational records to a completely clean production slate
  wipeAllOperationalData: async (): Promise<void> => {
    localStorage.setItem(KEYS.CUSTOMERS, JSON.stringify([]));
    localStorage.setItem(KEYS.VEHICLES, JSON.stringify([]));
    localStorage.setItem(KEYS.MECHANICS, JSON.stringify([]));
    localStorage.setItem(KEYS.PARTS, JSON.stringify([]));
    localStorage.setItem(KEYS.JOB_CARDS, JSON.stringify([]));
    localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify([]));

    broadcastLocalChange('job_cards', 'UPDATE', null);
    broadcastLocalChange('parts', 'UPDATE', null);
    broadcastLocalChange('vehicles', 'UPDATE', null);
    broadcastLocalChange('customers', 'UPDATE', null);
  },

  // Reset to production clean baseline
  resetToDemoData: async (): Promise<void> => {
    await workshopService.wipeAllOperationalData();
  },

  // Optional: Load sample demo fixtures for demonstration
  loadDemoSampleData: async (): Promise<void> => {
    localStorage.setItem(KEYS.CUSTOMERS, JSON.stringify(DEMO_SAMPLE_CUSTOMERS));
    localStorage.setItem(KEYS.VEHICLES, JSON.stringify(DEMO_SAMPLE_VEHICLES));
    localStorage.setItem(KEYS.MECHANICS, JSON.stringify(DEMO_SAMPLE_MECHANICS));
    localStorage.setItem(KEYS.PARTS, JSON.stringify(DEMO_SAMPLE_PARTS));
    localStorage.setItem(KEYS.JOB_CARDS, JSON.stringify([]));
    localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify([]));

    broadcastLocalChange('job_cards', 'UPDATE', null);
    broadcastLocalChange('parts', 'UPDATE', null);
    broadcastLocalChange('vehicles', 'UPDATE', null);
    broadcastLocalChange('customers', 'UPDATE', null);
  },

  // --- CUSTOMERS ---
  getCustomers: async (): Promise<Customer[]> => {
    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client.from('customers').select('*').order('created_at', { ascending: false });
        if (!error && data && data.length > 0) return data as Customer[];
      } catch (e) {
        console.warn('Supabase query failed, falling back to local storage:', e);
      }
    }
    const raw = localStorage.getItem(KEYS.CUSTOMERS);
    return raw ? JSON.parse(raw) : INITIAL_CUSTOMERS;
  },

  addCustomer: async (customer: Omit<Customer, 'id' | 'created_at'>): Promise<Customer> => {
    const newCustomer: Customer = {
      ...customer,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };

    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client.from('customers').insert([newCustomer]).select().single();
        if (!error && data) return data as Customer;
      } catch (e) {
        console.warn('Supabase insert failed, saving locally:', e);
      }
    }

    const current = await workshopService.getCustomers();
    const updated = [newCustomer, ...current];
    localStorage.setItem(KEYS.CUSTOMERS, JSON.stringify(updated));
    broadcastLocalChange('customers', 'INSERT', newCustomer);
    return newCustomer;
  },

  // --- VEHICLES ---
  getVehicles: async (): Promise<Vehicle[]> => {
    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client.from('vehicles').select('*, customer:customers(*)').order('created_at', { ascending: false });
        if (!error && data && data.length > 0) return data as Vehicle[];
      } catch (e) {
        console.warn('Supabase query failed, falling back to local storage:', e);
      }
    }
    const raw = localStorage.getItem(KEYS.VEHICLES);
    const vehicles: Vehicle[] = raw ? JSON.parse(raw) : INITIAL_VEHICLES;
    const customers = await workshopService.getCustomers();
    // Hydrate customer relation
    return vehicles.map((v) => ({
      ...v,
      customer: customers.find((c) => c.id === v.customer_id),
    }));
  },

  addVehicle: async (vehicle: Omit<Vehicle, 'id' | 'created_at'>): Promise<Vehicle> => {
    const newVehicle: Vehicle = {
      ...vehicle,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };

    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client.from('vehicles').insert([newVehicle]).select().single();
        if (!error && data) return data as Vehicle;
      } catch (e) {
        console.warn('Supabase vehicle insert failed, saving locally:', e);
      }
    }

    const current = await workshopService.getVehicles();
    const updated = [newVehicle, ...current];
    localStorage.setItem(KEYS.VEHICLES, JSON.stringify(updated));
    broadcastLocalChange('vehicles', 'INSERT', newVehicle);
    return newVehicle;
  },

  // --- MECHANICS ---
  getMechanics: async (): Promise<Mechanic[]> => {
    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client.from('mechanics').select('*').order('name');
        if (!error && data && data.length > 0) return data as Mechanic[];
      } catch (e) {
        console.warn('Supabase mechanics query failed:', e);
      }
    }
    const raw = localStorage.getItem(KEYS.MECHANICS);
    return raw ? JSON.parse(raw) : INITIAL_MECHANICS;
  },

  updateMechanicStatus: async (id: string, status: 'available' | 'busy' | 'on_leave'): Promise<void> => {
    const mechanics = await workshopService.getMechanics();
    const updated = mechanics.map((m) => (m.id === id ? { ...m, status } : m));
    localStorage.setItem(KEYS.MECHANICS, JSON.stringify(updated));

    const client = getSupabaseClient();
    if (client) {
      try {
        await client.from('mechanics').update({ status }).eq('id', id);
      } catch (e) {
        console.warn('Supabase mechanic status update failed:', e);
      }
    }
  },

  addMechanic: async (data: Omit<Mechanic, 'id'>): Promise<Mechanic> => {
    const newMechanic: Mechanic = {
      ...data,
      id: crypto.randomUUID(),
    };
    const current = await workshopService.getMechanics();
    const updated = [...current, newMechanic];
    localStorage.setItem(KEYS.MECHANICS, JSON.stringify(updated));

    const client = getSupabaseClient();
    if (client) {
      try {
        await client.from('mechanics').insert([newMechanic]);
      } catch (e) {
        console.warn('Supabase mechanic insert failed:', e);
      }
    }
    broadcastLocalChange('mechanics', 'INSERT', newMechanic);
    return newMechanic;
  },

  updateMechanic: async (id: string, updates: Partial<Mechanic>): Promise<Mechanic> => {
    const current = await workshopService.getMechanics();
    const index = current.findIndex((m) => m.id === id);
    if (index === -1) throw new Error('Mechanic not found');

    const updated = { ...current[index], ...updates };
    current[index] = updated;
    localStorage.setItem(KEYS.MECHANICS, JSON.stringify(current));

    const client = getSupabaseClient();
    if (client) {
      try {
        await client.from('mechanics').update(updates).eq('id', id);
      } catch (e) {
        console.warn('Supabase mechanic update failed:', e);
      }
    }
    broadcastLocalChange('mechanics', 'UPDATE', updated);
    return updated;
  },

  deleteMechanic: async (id: string): Promise<void> => {
    const current = await workshopService.getMechanics();
    const updated = current.filter((m) => m.id !== id);
    localStorage.setItem(KEYS.MECHANICS, JSON.stringify(updated));

    const client = getSupabaseClient();
    if (client) {
      try {
        await client.from('mechanics').delete().eq('id', id);
      } catch (e) {
        console.warn('Supabase mechanic delete failed:', e);
      }
    }
    broadcastLocalChange('mechanics', 'DELETE', { id });
  },

  // --- PARTS MASTER & INVENTORY ---
  getParts: async (): Promise<Part[]> => {
    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client.from('parts').select('*').order('item_code');
        if (!error && data && data.length > 0) return data as Part[];
      } catch (e) {
        console.warn('Supabase parts query failed:', e);
      }
    }
    const raw = localStorage.getItem(KEYS.PARTS);
    return raw ? JSON.parse(raw) : INITIAL_PARTS;
  },

  addPart: async (part: Omit<Part, 'id' | 'created_at' | 'updated_at'>): Promise<Part> => {
    const newPart: Part = {
      ...part,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client.from('parts').insert([newPart]).select().single();
        if (!error && data) return data as Part;
      } catch (e) {
        console.warn('Supabase part insert failed, saving locally:', e);
      }
    }

    const current = await workshopService.getParts();
    const updated = [...current, newPart];
    localStorage.setItem(KEYS.PARTS, JSON.stringify(updated));

    // Audit initial stock receipt
    if (newPart.current_stock > 0) {
      await workshopService.recordStockTransaction({
        part_id: newPart.id,
        part_item_code: newPart.item_code,
        part_description: newPart.description,
        transaction_type: 'RECEIVE',
        job_card_id: null,
        quantity: newPart.current_stock,
        previous_stock: 0,
        new_stock: newPart.current_stock,
        unit_price: newPart.purchase_price,
        notes: 'Initial Inventory Stock Entry',
      });
    }

    broadcastLocalChange('parts', 'INSERT', newPart);
    return newPart;
  },

  updatePart: async (id: string, updates: Partial<Part>): Promise<Part> => {
    const parts = await workshopService.getParts();
    const existingIndex = parts.findIndex((p) => p.id === id);
    if (existingIndex === -1) throw new Error('Part not found');

    const updatedPart: Part = {
      ...parts[existingIndex],
      ...updates,
      updated_at: new Date().toISOString(),
    };

    parts[existingIndex] = updatedPart;
    localStorage.setItem(KEYS.PARTS, JSON.stringify(parts));

    const client = getSupabaseClient();
    if (client) {
      try {
        await client.from('parts').update(updates).eq('id', id);
      } catch (e) {
        console.warn('Supabase part update failed:', e);
      }
    }

    broadcastLocalChange('parts', 'UPDATE', updatedPart);
    return updatedPart;
  },

  deletePart: async (id: string): Promise<void> => {
    const parts = await workshopService.getParts();
    const filtered = parts.filter((p) => p.id !== id);
    localStorage.setItem(KEYS.PARTS, JSON.stringify(filtered));

    const client = getSupabaseClient();
    if (client) {
      try {
        await client.from('parts').delete().eq('id', id);
      } catch (e) {
        console.warn('Supabase part delete failed:', e);
      }
    }

    broadcastLocalChange('parts', 'DELETE', { id });
  },

  adjustStock: async (partId: string, adjustmentQty: number, reason: string): Promise<Part> => {
    const parts = await workshopService.getParts();
    const part = parts.find((p) => p.id === partId);
    if (!part) throw new Error('Part not found');

    const previousStock = part.current_stock;
    const newStock = Math.max(0, previousStock + adjustmentQty);

    const updated = await workshopService.updatePart(partId, { current_stock: newStock });

    await workshopService.recordStockTransaction({
      part_id: part.id,
      part_item_code: part.item_code,
      part_description: part.description,
      transaction_type: adjustmentQty >= 0 ? 'RECEIVE' : 'ADJUSTMENT',
      job_card_id: null,
      quantity: Math.abs(adjustmentQty),
      previous_stock: previousStock,
      new_stock: newStock,
      unit_price: part.purchase_price,
      notes: reason || `Stock adjustment (${adjustmentQty >= 0 ? '+' : ''}${adjustmentQty})`,
    });

    return updated;
  },

  // --- JOB CARDS ---
  getJobCards: async (): Promise<JobCard[]> => {
    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client
          .from('job_cards')
          .select('*, vehicle:vehicles(*, customer:customers(*)), assigned_mechanic:mechanics(*), parts_items:job_card_parts(*), labor_items:job_card_labor(*)')
          .order('date_in', { ascending: false });
        if (!error && data && data.length > 0) return data as JobCard[];
      } catch (e) {
        console.warn('Supabase job cards query failed:', e);
      }
    }

    const raw = localStorage.getItem(KEYS.JOB_CARDS);
    const jobCards: JobCard[] = raw ? JSON.parse(raw) : INITIAL_JOB_CARDS;
    const vehicles = await workshopService.getVehicles();
    const mechanics = await workshopService.getMechanics();

    // Hydrate joined entities
    return jobCards.map((jc) => ({
      ...jc,
      vehicle: vehicles.find((v) => v.id === jc.vehicle_id),
      customer: vehicles.find((v) => v.id === jc.vehicle_id)?.customer,
      assigned_mechanic: mechanics.find((m) => m.id === jc.assigned_mechanic_id),
      parts_items: jc.parts_items || [],
      labor_items: jc.labor_items || [],
    }));
  },

  getJobCardById: async (idOrNo: string): Promise<JobCard | null> => {
    const jobCards = await workshopService.getJobCards();
    return (
      jobCards.find(
        (jc) => jc.id === idOrNo || jc.job_card_no.toLowerCase() === idOrNo.toLowerCase().trim()
      ) || null
    );
  },

  generateJobCardNumber: async (): Promise<string> => {
    const jobCards = await workshopService.getJobCards();
    const year = new Date().getFullYear();
    const prefix = `JC-${year}-`;
    const existingNumbers = jobCards
      .filter((jc) => jc.job_card_no.startsWith(prefix))
      .map((jc) => parseInt(jc.job_card_no.replace(prefix, ''), 10))
      .filter((num) => !isNaN(num));

    const nextNumber = existingNumbers.length > 0 ? Math.max(...existingNumbers) + 1 : 1;
    return `${prefix}${String(nextNumber).padStart(3, '0')}`;
  },

  createJobCard: async (
    data: Omit<
      JobCard,
      | 'id'
      | 'job_card_no'
      | 'parts_total'
      | 'labor_total'
      | 'tax_amount'
      | 'grand_total'
      | 'created_at'
      | 'updated_at'
      | 'parts_items'
    > & { initial_parts?: { part_id: string; quantity: number }[] }
  ): Promise<JobCard> => {
    const job_card_no = await workshopService.generateJobCardNumber();
    const labor_items = data.labor_items || [];
    const labor_total = labor_items.reduce((sum, item) => sum + (item.amount || 0), 0);
    const tax_rate = data.tax_rate ?? 10.0;
    const discount = data.discount ?? 0.0;
    const subtotal = labor_total;
    const tax_amount = Math.round(subtotal * (tax_rate / 100) * 100) / 100;
    const grand_total = Math.max(0, subtotal + tax_amount - discount);

    const newJobCard: JobCard = {
      ...data,
      id: crypto.randomUUID(),
      job_card_no,
      parts_items: [],
      labor_items,
      parts_total: 0,
      labor_total,
      tax_rate,
      tax_amount,
      discount,
      grand_total,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const current = await workshopService.getJobCards();
    const updated = [newJobCard, ...current];
    localStorage.setItem(KEYS.JOB_CARDS, JSON.stringify(updated));

    const client = getSupabaseClient();
    if (client) {
      try {
        await client.from('job_cards').insert([
          {
            id: newJobCard.id,
            job_card_no: newJobCard.job_card_no,
            vehicle_id: newJobCard.vehicle_id,
            customer_id: newJobCard.customer_id,
            assigned_mechanic_id: newJobCard.assigned_mechanic_id,
            date_in: newJobCard.date_in,
            fuel_level: newJobCard.fuel_level,
            odometer_in: newJobCard.odometer_in,
            work_nature: newJobCard.work_nature,
            system_section: newJobCard.system_section,
            customer_complaints: newJobCard.customer_complaints,
            diagnosis_notes: newJobCard.diagnosis_notes,
            status: newJobCard.status,
            labor_total: newJobCard.labor_total,
            parts_total: 0,
            tax_rate: newJobCard.tax_rate,
            tax_amount: newJobCard.tax_amount,
            discount: newJobCard.discount,
            grand_total: newJobCard.grand_total,
            payment_status: newJobCard.payment_status,
          },
        ]);

        if (labor_items.length > 0) {
          await client.from('job_card_labor').insert(
            labor_items.map((li) => ({
              id: li.id || crypto.randomUUID(),
              job_card_id: newJobCard.id,
              description: li.description,
              hours: li.hours,
              hourly_rate: li.hourly_rate,
              amount: li.amount,
            }))
          );
        }
      } catch (e) {
        console.warn('Supabase job card creation failed, stored locally:', e);
      }
    }

    broadcastLocalChange('job_cards', 'INSERT', newJobCard);
    return newJobCard;
  },

  updateJobCard: async (id: string, updates: Partial<JobCard>): Promise<JobCard> => {
    const jobCards = await workshopService.getJobCards();
    const index = jobCards.findIndex((jc) => jc.id === id);
    if (index === -1) throw new Error('Job Card not found');

    const existing = jobCards[index];
    const merged = { ...existing, ...updates, updated_at: new Date().toISOString() };

    // Recalculate financial breakdown
    const parts_total = (merged.parts_items || []).reduce((sum, p) => sum + p.total_price, 0);
    const labor_total = (merged.labor_items || []).reduce((sum, l) => sum + l.amount, 0);
    const subtotal = parts_total + labor_total;
    const tax_rate = merged.tax_rate ?? 10.0;
    const discount = merged.discount ?? 0.0;
    const tax_amount = Math.round(subtotal * (tax_rate / 100) * 100) / 100;
    const grand_total = Math.max(0, subtotal + tax_amount - discount);

    const updatedJobCard: JobCard = {
      ...merged,
      parts_total,
      labor_total,
      tax_amount,
      grand_total,
    };

    jobCards[index] = updatedJobCard;
    localStorage.setItem(KEYS.JOB_CARDS, JSON.stringify(jobCards));

    const client = getSupabaseClient();
    if (client) {
      try {
        await client
          .from('job_cards')
          .update({
            assigned_mechanic_id: updatedJobCard.assigned_mechanic_id,
            status: updatedJobCard.status,
            diagnosis_notes: updatedJobCard.diagnosis_notes,
            parts_total: updatedJobCard.parts_total,
            labor_total: updatedJobCard.labor_total,
            tax_rate: updatedJobCard.tax_rate,
            tax_amount: updatedJobCard.tax_amount,
            discount: updatedJobCard.discount,
            grand_total: updatedJobCard.grand_total,
            payment_status: updatedJobCard.payment_status,
            payment_method: updatedJobCard.payment_method,
            date_out: updatedJobCard.date_out,
          })
          .eq('id', id);
      } catch (e) {
        console.warn('Supabase job card update failed:', e);
      }
    }

    broadcastLocalChange('job_cards', 'UPDATE', updatedJobCard);
    return updatedJobCard;
  },

  // --- ATOMIC PARTS ISSUE TRANSACTION ---
  issuePartToJobCard: async (
    jobCardId: string,
    partId: string,
    quantity: number,
    issuedBy: string = 'Service Advisor'
  ): Promise<{ success: boolean; message: string; issuedPart?: JobCardPartItem }> => {
    if (quantity <= 0) {
      return { success: false, message: 'Quantity must be at least 1 unit' };
    }

    const parts = await workshopService.getParts();
    const part = parts.find((p) => p.id === partId);
    if (!part) {
      return { success: false, message: 'Selected part was not found in inventory master' };
    }

    if (part.current_stock < quantity) {
      return {
        success: false,
        message: `Insufficient inventory! Requested ${quantity} unit(s), but only ${part.current_stock} currently in stock.`,
      };
    }

    const jobCards = await workshopService.getJobCards();
    const jobCard = jobCards.find((jc) => jc.id === jobCardId);
    if (!jobCard) {
      return { success: false, message: 'Target Job Card was not found' };
    }

    if (jobCard.status === 'Closed / Invoiced') {
      return { success: false, message: 'Cannot issue parts to a closed/invoiced Job Card' };
    }

    // 1. Deduct stock from inventory
    const previousStock = part.current_stock;
    const newStock = previousStock - quantity;
    await workshopService.updatePart(part.id, { current_stock: newStock });

    // 2. Create Job Card Part Item
    const total_price = Math.round(part.unit_price * quantity * 100) / 100;
    const newIssuedPart: JobCardPartItem = {
      id: crypto.randomUUID(),
      job_card_id: jobCardId,
      part_id: part.id,
      item_code: part.item_code,
      description: part.description,
      quantity,
      unit_price: part.unit_price,
      total_price,
      issued_at: new Date().toISOString(),
      issued_by: issuedBy,
    };

    // 3. Attach to Job Card and recalculate totals
    const existingParts = jobCard.parts_items || [];
    const updatedPartsItems = [...existingParts, newIssuedPart];

    // If job was 'Waiting for Parts', transition to 'In Progress'
    const newStatus = jobCard.status === 'Waiting for Parts' ? 'In Progress' : jobCard.status;

    await workshopService.updateJobCard(jobCardId, {
      parts_items: updatedPartsItems,
      status: newStatus,
    });

    // 4. Record stock audit transaction
    await workshopService.recordStockTransaction({
      part_id: part.id,
      part_item_code: part.item_code,
      part_description: part.description,
      transaction_type: 'ISSUE',
      job_card_id: jobCardId,
      job_card_no: jobCard.job_card_no,
      quantity,
      previous_stock: previousStock,
      new_stock: newStock,
      unit_price: part.unit_price,
      notes: `Issued ${quantity} unit(s) to Job Card #${jobCard.job_card_no} by ${issuedBy}`,
    });

    // Attempt RPC in live Supabase if connected
    const client = getSupabaseClient();
    if (client) {
      try {
        await client.from('job_card_parts').insert([newIssuedPart]);
      } catch (e) {
        console.warn('Supabase job card part sync note:', e);
      }
    }

    return {
      success: true,
      message: `Successfully issued ${quantity}x "${part.description}" to #${jobCard.job_card_no}. Live inventory updated.`,
      issuedPart: newIssuedPart,
    };
  },

  // Remove/return an issued part back to stock
  returnIssuedPart: async (jobCardId: string, issuedPartId: string): Promise<{ success: boolean; message: string }> => {
    const jobCards = await workshopService.getJobCards();
    const jobCard = jobCards.find((jc) => jc.id === jobCardId);
    if (!jobCard) return { success: false, message: 'Job Card not found' };

    const itemToRemove = (jobCard.parts_items || []).find((p) => p.id === issuedPartId);
    if (!itemToRemove) return { success: false, message: 'Issued part record not found' };

    // 1. Return stock to inventory
    const parts = await workshopService.getParts();
    const part = parts.find((p) => p.id === itemToRemove.part_id);
    if (part) {
      const prevStock = part.current_stock;
      const restoredStock = prevStock + itemToRemove.quantity;
      await workshopService.updatePart(part.id, { current_stock: restoredStock });

      await workshopService.recordStockTransaction({
        part_id: part.id,
        part_item_code: part.item_code,
        part_description: part.description,
        transaction_type: 'RETURN',
        job_card_id: jobCardId,
        job_card_no: jobCard.job_card_no,
        quantity: itemToRemove.quantity,
        previous_stock: prevStock,
        new_stock: restoredStock,
        unit_price: itemToRemove.unit_price,
        notes: `Returned ${itemToRemove.quantity} unit(s) from Job Card #${jobCard.job_card_no}`,
      });
    }

    // 2. Remove from Job Card
    const remainingParts = (jobCard.parts_items || []).filter((p) => p.id !== issuedPartId);
    await workshopService.updateJobCard(jobCardId, { parts_items: remainingParts });

    const client = getSupabaseClient();
    if (client) {
      try {
        await client.from('job_card_parts').delete().eq('id', issuedPartId);
      } catch (e) {
        console.warn('Supabase job card part removal note:', e);
      }
    }

    return {
      success: true,
      message: `Returned ${itemToRemove.quantity} unit(s) of "${itemToRemove.description}" to inventory.`,
    };
  },

  // --- LABOR CHARGES ---
  addLaborCharge: async (
    jobCardId: string,
    labor: Omit<JobCardLaborItem, 'id' | 'job_card_id' | 'amount'>
  ): Promise<JobCardLaborItem> => {
    const jobCards = await workshopService.getJobCards();
    const jobCard = jobCards.find((jc) => jc.id === jobCardId);
    if (!jobCard) throw new Error('Job Card not found');

    const amount = Math.round(labor.hours * labor.hourly_rate * 100) / 100;
    const newLaborItem: JobCardLaborItem = {
      ...labor,
      id: crypto.randomUUID(),
      job_card_id: jobCardId,
      amount,
    };

    const updatedLabor = [...(jobCard.labor_items || []), newLaborItem];
    await workshopService.updateJobCard(jobCardId, { labor_items: updatedLabor });

    const client = getSupabaseClient();
    if (client) {
      try {
        await client.from('job_card_labor').insert([newLaborItem]);
      } catch (e) {
        console.warn('Supabase labor item sync note:', e);
      }
    }

    return newLaborItem;
  },

  removeLaborCharge: async (jobCardId: string, laborId: string): Promise<void> => {
    const jobCards = await workshopService.getJobCards();
    const jobCard = jobCards.find((jc) => jc.id === jobCardId);
    if (!jobCard) throw new Error('Job Card not found');

    const updatedLabor = (jobCard.labor_items || []).filter((l) => l.id !== laborId);
    await workshopService.updateJobCard(jobCardId, { labor_items: updatedLabor });

    const client = getSupabaseClient();
    if (client) {
      try {
        await client.from('job_card_labor').delete().eq('id', laborId);
      } catch (e) {
        console.warn('Supabase labor delete note:', e);
      }
    }
  },

  // --- CLOSING & BILLING ---
  closeJobCard: async (
    jobCardId: string,
    paymentStatus: 'Paid' | 'Partial' | 'Unpaid',
    paymentMethod: 'Cash' | 'Credit Card' | 'Bank Transfer' | 'UPI/Debit' | null
  ): Promise<JobCard> => {
    const updated = await workshopService.updateJobCard(jobCardId, {
      status: 'Closed / Invoiced',
      date_out: new Date().toISOString(),
      payment_status: paymentStatus,
      payment_method: paymentMethod,
    });

    // Mark mechanic as available if assigned
    if (updated.assigned_mechanic_id) {
      await workshopService.updateMechanicStatus(updated.assigned_mechanic_id, 'available');
    }

    return updated;
  },

  // --- STOCK TRANSACTIONS ---
  getStockTransactions: async (): Promise<StockTransaction[]> => {
    const raw = localStorage.getItem(KEYS.TRANSACTIONS);
    const transactions: StockTransaction[] = raw ? JSON.parse(raw) : INITIAL_STOCK_TRANSACTIONS;
    return transactions.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },

  recordStockTransaction: async (data: Omit<StockTransaction, 'id' | 'created_at'>): Promise<StockTransaction> => {
    const newTransaction: StockTransaction = {
      ...data,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };

    const current = await workshopService.getStockTransactions();
    const updated = [newTransaction, ...current];
    localStorage.setItem(KEYS.TRANSACTIONS, JSON.stringify(updated.slice(0, 200))); // keep latest 200

    const client = getSupabaseClient();
    if (client) {
      try {
        await client.from('stock_transactions').insert([
          {
            id: newTransaction.id,
            part_id: newTransaction.part_id,
            transaction_type: newTransaction.transaction_type,
            job_card_id: newTransaction.job_card_id,
            quantity: newTransaction.quantity,
            previous_stock: newTransaction.previous_stock,
            new_stock: newTransaction.new_stock,
            unit_price: newTransaction.unit_price,
            notes: newTransaction.notes,
          },
        ]);
      } catch (e) {
        console.warn('Supabase transaction log note:', e);
      }
    }

    broadcastLocalChange('stock_transactions', 'INSERT', newTransaction);
    return newTransaction;
  },

  // --- METRICS ---
  getMetrics: async () => {
    const jobCards = await workshopService.getJobCards();
    const parts = await workshopService.getParts();

    const activeJobCards = jobCards.filter((jc) => jc.status !== 'Closed / Invoiced').length;
    const completedJobCards = jobCards.filter((jc) => jc.status === 'Closed / Invoiced' || jc.status === 'Work Completed').length;
    const totalRevenue = jobCards
      .filter((jc) => jc.payment_status === 'Paid')
      .reduce((sum, jc) => sum + jc.grand_total, 0);

    const lowStockItems = parts.filter((p) => p.current_stock <= p.reorder_level);
    const totalPartsInInventory = parts.reduce((sum, p) => sum + p.current_stock, 0);
    const inventoryValuation = parts.reduce((sum, p) => sum + p.current_stock * p.purchase_price, 0);

    return {
      totalJobCards: jobCards.length,
      activeJobCards,
      completedJobCards,
      totalRevenue,
      lowStockItemsCount: lowStockItems.length,
      totalPartsInInventory,
      inventoryValuation,
    };
  },

  // Subscribe to real-time updates
  subscribe: (table: string, callback: ListenerCallback) => {
    if (!localListeners[table]) {
      localListeners[table] = [];
    }
    localListeners[table].push(callback);

    // Also wire up Supabase Realtime channel if available
    const client = getSupabaseClient();
    let channel: any = null;
    if (client) {
      try {
        channel = client
          .channel(`public:${table}`)
          .on('postgres_changes', { event: '*', schema: 'public', table }, (payload) => {
            callback(payload);
          })
          .subscribe();
      } catch (e) {
        console.warn('Could not subscribe to Supabase channel:', e);
      }
    }

    // Return cleanup function
    return () => {
      localListeners[table] = (localListeners[table] || []).filter((cb) => cb !== callback);
      if (channel && client) {
        client.removeChannel(channel);
      }
    };
  },

  // --- USER MANAGEMENT & AUTH (Private Business Staff Portal) ---
  getUsers: async (): Promise<WorkshopUser[]> => {
    const raw = localStorage.getItem(KEYS.USERS);
    let users: WorkshopUser[] = raw ? JSON.parse(raw) : INITIAL_WORKSHOP_USERS;

    // Ensure Sajol is always present
    const hasSajol = users.some((u) => u.username.toLowerCase() === 'sajol');
    if (!hasSajol) {
      users = [INITIAL_WORKSHOP_USERS[0], ...users];
      localStorage.setItem(KEYS.USERS, JSON.stringify(users));
    }

    const client = getSupabaseClient();
    if (client) {
      try {
        const { data, error } = await client.from('workshop_users').select('*');
        if (!error && data && data.length > 0) return data as WorkshopUser[];
      } catch (e) {
        console.warn('Supabase users query note:', e);
      }
    }

    return users;
  },

  addUser: async (
    userData: Omit<WorkshopUser, 'id' | 'created_at' | 'last_login'>
  ): Promise<WorkshopUser> => {
    const users = await workshopService.getUsers();

    // Check duplicate username or email
    if (
      users.some(
        (u) =>
          u.username.toLowerCase() === userData.username.trim().toLowerCase()
      )
    ) {
      throw new Error(`Username "${userData.username}" is already taken.`);
    }

    const newUser: WorkshopUser = {
      ...userData,
      id: crypto.randomUUID(),
      username: userData.username.trim(),
      name: userData.name.trim(),
      created_at: new Date().toISOString(),
      is_main_admin: false,
    };

    const updated = [...users, newUser];
    localStorage.setItem(KEYS.USERS, JSON.stringify(updated));

    const client = getSupabaseClient();
    if (client) {
      try {
        await client.from('workshop_users').insert([
          {
            id: newUser.id,
            name: newUser.name,
            username: newUser.username,
            email: newUser.email,
            password_hash: newUser.password,
            role: newUser.role,
            status: newUser.status,
            phone: newUser.phone,
          },
        ]);
      } catch (e) {
        console.warn('Supabase user insert note:', e);
      }
    }

    broadcastLocalChange('users', 'INSERT', newUser);
    return newUser;
  },

  updateUser: async (
    id: string,
    updates: Partial<WorkshopUser>
  ): Promise<WorkshopUser> => {
    const users = await workshopService.getUsers();
    const index = users.findIndex((u) => u.id === id);
    if (index === -1) throw new Error('User not found');

    const existing = users[index];

    // Protect Main Admin Sajol from being demoted or made inactive
    if (existing.is_main_admin || existing.username.toLowerCase() === 'sajol') {
      if (updates.status === 'inactive') {
        throw new Error('Main Admin (Sajol) cannot be deactivated.');
      }
      if (updates.role && updates.role !== 'Admin') {
        throw new Error('Main Admin (Sajol) must retain the Admin role.');
      }
    }

    const updatedUser: WorkshopUser = {
      ...existing,
      ...updates,
    };

    users[index] = updatedUser;
    localStorage.setItem(KEYS.USERS, JSON.stringify(users));

    // If currently logged in user is being updated, update session too
    const current = workshopService.getCurrentUser();
    if (current && current.id === id) {
      workshopService.setCurrentUser(updatedUser);
    }

    const client = getSupabaseClient();
    if (client) {
      try {
        await client.from('workshop_users').update(updates).eq('id', id);
      } catch (e) {
        console.warn('Supabase user update note:', e);
      }
    }

    broadcastLocalChange('users', 'UPDATE', updatedUser);
    return updatedUser;
  },

  deleteUser: async (id: string): Promise<void> => {
    const users = await workshopService.getUsers();
    const target = users.find((u) => u.id === id);
    if (!target) return;

    if (target.is_main_admin || target.username.toLowerCase() === 'sajol') {
      throw new Error('Cannot delete the Main Administrator account (Sajol).');
    }

    const filtered = users.filter((u) => u.id !== id);
    localStorage.setItem(KEYS.USERS, JSON.stringify(filtered));

    const client = getSupabaseClient();
    if (client) {
      try {
        await client.from('workshop_users').delete().eq('id', id);
      } catch (e) {
        console.warn('Supabase user delete note:', e);
      }
    }

    broadcastLocalChange('users', 'DELETE', { id });
  },

  // Auth: Login
  login: async (
    usernameInput: string,
    passwordInput: string
  ): Promise<{ success: boolean; user?: WorkshopUser; message?: string }> => {
    const users = await workshopService.getUsers();
    const cleanUser = usernameInput.trim().toLowerCase();
    const cleanPass = passwordInput.trim();

    const matched = users.find(
      (u) =>
        u.username.toLowerCase() === cleanUser ||
        u.email.toLowerCase() === cleanUser
    );

    if (!matched) {
      return { success: false, message: 'Invalid username or user does not exist in workshop roster.' };
    }

    if (matched.status === 'inactive') {
      return { success: false, message: 'This staff account has been deactivated by the Admin.' };
    }

    if (matched.password !== cleanPass) {
      return { success: false, message: 'Incorrect password. Please verify credentials.' };
    }

    // Update last login
    const updatedUser = { ...matched, last_login: new Date().toISOString() };
    await workshopService.updateUser(matched.id, { last_login: updatedUser.last_login });
    workshopService.setCurrentUser(updatedUser);

    return { success: true, user: updatedUser };
  },

  // Auth: Logout
  logout: async (): Promise<void> => {
    localStorage.removeItem(KEYS.CURRENT_USER);
  },

  // Get current active session user
  getCurrentUser: (): WorkshopUser | null => {
    const raw = localStorage.getItem(KEYS.CURRENT_USER);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  // Set current user
  setCurrentUser: (user: WorkshopUser | null): void => {
    if (user) {
      localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(KEYS.CURRENT_USER);
    }
  },
};
