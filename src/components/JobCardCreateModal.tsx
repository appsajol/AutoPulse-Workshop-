import React, { useState } from 'react';
import { Customer, Vehicle, Mechanic, WorkNature, SystemSection, FuelType, JobCardLaborItem } from '../types/workshop';
import { workshopService } from '../lib/supabase';
import {
  X,
  Plus,
  Trash2,
  Car,
  User,
  Wrench,
  Fuel,
  Gauge,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Calendar,
} from 'lucide-react';

interface JobCardCreateModalProps {
  vehicles: Vehicle[];
  customers: Customer[];
  mechanics: Mechanic[];
  onClose: () => void;
  onSuccess: (newJobCardNo: string) => void;
}

const COMMON_COMPLAINTS = [
  'Periodic Oil & Filter Service',
  'Brake Squealing / Low Brake Pedal',
  'Check Engine Light On',
  'Engine Overheating / Coolant Leak',
  'AC Blowing Warm Air',
  'Steering Vibration at 60mph',
  'Battery Discharging / Slow Crank',
  'Suspension Thumping on Bumps',
  'Transmission Jerk when Shifting',
];

const WORK_NATURES: WorkNature[] = [
  'Scheduled Maintenance',
  'Mechanical Repair',
  'Electrical & Diagnostics',
  'Brake & Suspension',
  'HVAC / AC Service',
  'Transmission & Clutch',
  'Bodywork & Painting',
  'Inspection & Tune-up',
];

const SYSTEM_SECTIONS: SystemSection[] = [
  'Engine & Powertrain',
  'Brakes & ABS',
  'Suspension & Steering',
  'Electrical & Sensors',
  'Cooling & Heating',
  'Transmission',
  'Exhaust & Emissions',
  'Interior & Trim',
];

export const JobCardCreateModal: React.FC<JobCardCreateModalProps> = ({
  vehicles,
  customers,
  mechanics,
  onClose,
  onSuccess,
}) => {
  const [activeTab, setActiveTab] = useState<'vehicle' | 'job_details' | 'labor'>('vehicle');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Vehicle selection mode: 'existing' or 'new'
  const [vehicleMode, setVehicleMode] = useState<'existing' | 'new'>('existing');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(vehicles[0]?.id || '');

  // New Customer & Vehicle fields
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [newCustomerEmail, setNewCustomerEmail] = useState('');
  const [newCustomerAddress, setNewCustomerAddress] = useState('');

  const [newRegNo, setNewRegNo] = useState('');
  const [newMake, setNewMake] = useState('Toyota');
  const [newModel, setNewModel] = useState('');
  const [newYear, setNewYear] = useState<number>(2022);
  const [newChassisNo, setNewChassisNo] = useState('');
  const [newEngineNo, setNewEngineNo] = useState('');
  const [newColor, setNewColor] = useState('Silver');
  const [newFuelType, setNewFuelType] = useState<FuelType>('Petrol');

  // Job Details
  const [odometerIn, setOdometerIn] = useState<number>(45000);
  const [fuelLevel, setFuelLevel] = useState<'E' | '1/4' | '1/2' | '3/4' | 'F'>('1/2');
  const [workNature, setWorkNature] = useState<WorkNature>('Scheduled Maintenance');
  const [systemSection, setSystemSection] = useState<SystemSection>('Engine & Powertrain');
  const [assignedMechanicId, setAssignedMechanicId] = useState<string>(mechanics[0]?.id || '');

  // Complaints
  const [complaints, setComplaints] = useState<string[]>(['Periodic 45,000 km Service', 'Inspect front brakes']);
  const [complaintInput, setComplaintInput] = useState('');
  const [diagnosisNotes, setDiagnosisNotes] = useState('');

  // Labor Items
  const [laborItems, setLaborItems] = useState<Array<{ description: string; hours: number; hourly_rate: number; amount: number }>>([
    {
      description: 'Standard Periodic Service & Multi-point Vehicle Inspection',
      hours: 1.5,
      hourly_rate: 65,
      amount: 97.5,
    },
  ]);
  const [taxRate, setTaxRate] = useState<number>(10);
  const [discount, setDiscount] = useState<number>(0);

  // Helper for adding complaint
  const handleAddComplaint = (text?: string) => {
    const val = text || complaintInput.trim();
    if (val && !complaints.includes(val)) {
      setComplaints([...complaints, val]);
      if (!text) setComplaintInput('');
    }
  };

  const handleRemoveComplaint = (index: number) => {
    setComplaints(complaints.filter((_, i) => i !== index));
  };

  // Helper for labor items
  const handleAddLaborRow = () => {
    setLaborItems([
      ...laborItems,
      {
        description: '',
        hours: 1.0,
        hourly_rate: 65,
        amount: 65,
      },
    ]);
  };

  const handleLaborChange = (index: number, field: string, val: any) => {
    const updated = [...laborItems];
    const item = { ...updated[index], [field]: val };
    if (field === 'hours' || field === 'hourly_rate') {
      const h = field === 'hours' ? parseFloat(val) || 0 : item.hours;
      const r = field === 'hourly_rate' ? parseFloat(val) || 0 : item.hourly_rate;
      item.amount = Math.round(h * r * 100) / 100;
    }
    updated[index] = item;
    setLaborItems(updated);
  };

  const handleRemoveLaborRow = (index: number) => {
    setLaborItems(laborItems.filter((_, i) => i !== index));
  };

  const laborTotal = laborItems.reduce((acc, curr) => acc + (curr.amount || 0), 0);
  const estimatedTax = Math.round(laborTotal * (taxRate / 100) * 100) / 100;
  const estimatedGrandTotal = Math.max(0, laborTotal + estimatedTax - discount);

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      let finalVehicleId = selectedVehicleId;
      let finalCustomerId = '';

      if (vehicleMode === 'new') {
        if (!newCustomerName || !newCustomerPhone) {
          throw new Error('Please provide customer name and phone number');
        }
        if (!newRegNo || !newModel) {
          throw new Error('Please provide vehicle registration number and model');
        }

        // 1. Create Customer
        const createdCustomer = await workshopService.addCustomer({
          name: newCustomerName.trim(),
          phone: newCustomerPhone.trim(),
          email: newCustomerEmail.trim() || `${newCustomerName.toLowerCase().replace(/\s+/g, '.')}@example.com`,
          address: newCustomerAddress.trim() || 'Local Customer',
        });
        finalCustomerId = createdCustomer.id;

        // 2. Create Vehicle
        const createdVehicle = await workshopService.addVehicle({
          customer_id: createdCustomer.id,
          registration_no: newRegNo.trim().toUpperCase(),
          make: newMake,
          model: newModel.trim(),
          year: newYear,
          chassis_no: newChassisNo.trim() || `VIN-${Date.now().toString().slice(-8)}`,
          engine_no: newEngineNo.trim() || `ENG-${Date.now().toString().slice(-6)}`,
          color: newColor,
          fuel_type: newFuelType,
          odometer_reading: odometerIn,
        });
        finalVehicleId = createdVehicle.id;
      } else {
        const existingVehicle = vehicles.find((v) => v.id === selectedVehicleId);
        if (!existingVehicle) throw new Error('Please select a valid vehicle');
        finalCustomerId = existingVehicle.customer_id;
      }

      // Format Labor Items with proper IDs
      const formattedLabor: JobCardLaborItem[] = laborItems
        .filter((l) => l.description.trim().length > 0)
        .map((l) => ({
          id: crypto.randomUUID(),
          job_card_id: '',
          description: l.description.trim(),
          hours: l.hours,
          hourly_rate: l.hourly_rate,
          amount: l.amount,
        }));

      // Create Job Card
      const newCard = await workshopService.createJobCard({
        vehicle_id: finalVehicleId,
        customer_id: finalCustomerId,
        assigned_mechanic_id: assignedMechanicId || null,
        date_in: new Date().toISOString(),
        date_out: null,
        fuel_level: fuelLevel,
        odometer_in: odometerIn,
        work_nature: workNature,
        system_section: systemSection,
        customer_complaints: complaints,
        diagnosis_notes: diagnosisNotes.trim(),
        status: 'Open',
        labor_items: formattedLabor,
        tax_rate: taxRate,
        discount: discount,
        payment_status: 'Unpaid',
        payment_method: null,
      });

      // Update mechanic busy status if assigned
      if (assignedMechanicId) {
        await workshopService.updateMechanicStatus(assignedMechanicId, 'busy');
      }

      onSuccess(newCard.job_card_no);
    } catch (err: any) {
      console.error('Failed to create Job Card:', err);
      setErrorMsg(err.message || 'Failed to create Job Card. Please verify entries.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentSelectedVehicle = vehicles.find((v) => v.id === selectedVehicleId);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600 rounded-xl">
              <Car className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Create New Job Card Work Order</h2>
              <p className="text-xs text-slate-400">
                Log customer complaints, vehicle intake diagnostics, and assign labor
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 pt-3 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('vehicle')}
            className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-colors border-b-2 flex items-center gap-2 ${
              activeTab === 'vehicle'
                ? 'bg-white text-blue-600 border-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 border-transparent'
            }`}
          >
            <Car className="w-4 h-4" />
            1. Vehicle & Customer
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('job_details')}
            className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-colors border-b-2 flex items-center gap-2 ${
              activeTab === 'job_details'
                ? 'bg-white text-blue-600 border-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 border-transparent'
            }`}
          >
            <Wrench className="w-4 h-4" />
            2. Complaints & Diagnostics
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('labor')}
            className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-colors border-b-2 flex items-center gap-2 ${
              activeTab === 'labor'
                ? 'bg-white text-blue-600 border-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 border-transparent'
            }`}
          >
            <Gauge className="w-4 h-4" />
            3. Labor Operations & Charges ({laborItems.length})
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* TAB 1: VEHICLE & CUSTOMER */}
          {activeTab === 'vehicle' && (
            <div className="space-y-6">
              {/* Choose Existing vs New Vehicle */}
              <div className="flex gap-4 p-1.5 bg-slate-100 rounded-xl max-w-md">
                <button
                  type="button"
                  onClick={() => setVehicleMode('existing')}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                    vehicleMode === 'existing'
                      ? 'bg-white text-slate-900 shadow-xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Select Existing Vehicle
                </button>
                <button
                  type="button"
                  onClick={() => setVehicleMode('new')}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                    vehicleMode === 'new'
                      ? 'bg-white text-slate-900 shadow-xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  + Register New Vehicle & Owner
                </button>
              </div>

              {vehicleMode === 'existing' ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Select Vehicle from Supabase Database
                    </label>
                    <select
                      value={selectedVehicleId}
                      onChange={(e) => setSelectedVehicleId(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-medium"
                    >
                      {vehicles.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.registration_no} • {v.year} {v.make} {v.model} (Owner: {v.customer?.name || 'Walk-in'})
                        </option>
                      ))}
                    </select>
                  </div>

                  {currentSelectedVehicle && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <span className="text-slate-500 block mb-0.5">Owner / Customer</span>
                        <span className="font-bold text-slate-800 text-sm">{currentSelectedVehicle.customer?.name}</span>
                        <span className="text-slate-500 block mt-0.5">{currentSelectedVehicle.customer?.phone}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block mb-0.5">Vehicle Specs</span>
                        <span className="font-bold text-slate-800">
                          {currentSelectedVehicle.year} {currentSelectedVehicle.make} {currentSelectedVehicle.model}
                        </span>
                        <span className="text-slate-500 block font-mono text-[11px] mt-0.5">
                          VIN: {currentSelectedVehicle.chassis_no}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4 border border-blue-100 bg-blue-50/30 rounded-xl p-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-blue-800 mb-2 flex items-center gap-1.5">
                    <User className="w-4 h-4 text-blue-600" />
                    Customer Contact Information
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Full Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Robert Walker"
                        value={newCustomerName}
                        onChange={(e) => setNewCustomerName(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Phone Number *</label>
                      <input
                        type="tel"
                        required
                        placeholder="+1 (555) 000-0000"
                        value={newCustomerPhone}
                        onChange={(e) => setNewCustomerPhone(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Email Address</label>
                      <input
                        type="email"
                        placeholder="customer@domain.com"
                        value={newCustomerEmail}
                        onChange={(e) => setNewCustomerEmail(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Street Address</label>
                      <input
                        type="text"
                        placeholder="City, State / ZIP"
                        value={newCustomerAddress}
                        onChange={(e) => setNewCustomerAddress(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="text-xs font-bold uppercase tracking-wider text-blue-800 mt-4 mb-2 flex items-center gap-1.5 pt-2 border-t border-blue-200">
                    <Car className="w-4 h-4 text-blue-600" />
                    Vehicle Identification
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">License Plate / Reg No *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. CA-8X992"
                        value={newRegNo}
                        onChange={(e) => setNewRegNo(e.target.value.toUpperCase())}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono font-bold text-xs uppercase focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Make</label>
                      <input
                        type="text"
                        required
                        placeholder="Toyota, Ford, Honda..."
                        value={newMake}
                        onChange={(e) => setNewMake(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Model & Trim *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Camry SE 2.5L"
                        value={newModel}
                        onChange={(e) => setNewModel(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Model Year</label>
                      <input
                        type="number"
                        min={1990}
                        max={2026}
                        value={newYear}
                        onChange={(e) => setNewYear(parseInt(e.target.value, 10) || 2022)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Fuel Type</label>
                      <select
                        value={newFuelType}
                        onChange={(e) => setNewFuelType(e.target.value as FuelType)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="Petrol">Petrol / Gasoline</option>
                        <option value="Diesel">Diesel</option>
                        <option value="Hybrid">Hybrid (HEV/PHEV)</option>
                        <option value="Electric">All-Electric (BEV)</option>
                        <option value="CNG">CNG / Gas</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Exterior Color</label>
                      <input
                        type="text"
                        placeholder="White, Black, Blue..."
                        value={newColor}
                        onChange={(e) => setNewColor(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block font-medium text-slate-700 mb-1">Chassis / VIN No</label>
                      <input
                        type="text"
                        placeholder="17-character VIN"
                        value={newChassisNo}
                        onChange={(e) => setNewChassisNo(e.target.value.toUpperCase())}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono text-xs focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Engine Number</label>
                      <input
                        type="text"
                        placeholder="Engine serial code"
                        value={newEngineNo}
                        onChange={(e) => setNewEngineNo(e.target.value.toUpperCase())}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono text-xs focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Intake Readings */}
              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-200">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <Gauge className="w-4 h-4 text-blue-600" />
                    Current Odometer In (Mileage)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      required
                      min={0}
                      value={odometerIn}
                      onChange={(e) => setOdometerIn(parseInt(e.target.value, 10) || 0)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono font-bold focus:ring-2 focus:ring-blue-500 focus:bg-white"
                    />
                    <span className="absolute right-3.5 top-2.5 text-xs text-slate-400 font-semibold">km / mi</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                    <Fuel className="w-4 h-4 text-amber-600" />
                    Intake Fuel Level
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {(['E', '1/4', '1/2', '3/4', 'F'] as const).map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setFuelLevel(level)}
                        className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                          fuelLevel === level
                            ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                            : 'bg-slate-50 text-slate-600 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: COMPLAINTS & DIAGNOSTICS */}
          {activeTab === 'job_details' && (
            <div className="space-y-6">
              {/* Classification */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nature of Work
                  </label>
                  <select
                    value={workNature}
                    onChange={(e) => setWorkNature(e.target.value as WorkNature)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500"
                  >
                    {WORK_NATURES.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Primary System / Section
                  </label>
                  <select
                    value={systemSection}
                    onChange={(e) => setSystemSection(e.target.value as SystemSection)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500"
                  >
                    {SYSTEM_SECTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Assigned Mechanic */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Assign Lead Mechanic / Technician
                </label>
                <select
                  value={assignedMechanicId}
                  onChange={(e) => setAssignedMechanicId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">-- Unassigned (Assign Later) --</option>
                  {mechanics.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} • {m.specialty} ({m.status.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>

              {/* Customer Complaints Tag Manager */}
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Customer Complaints & Symptoms
                </label>

                {/* Input box */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={complaintInput}
                    onChange={(e) => setComplaintInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddComplaint();
                      }
                    }}
                    placeholder="Type symptom (e.g. Engine knock at cold start) and press Add"
                    className="flex-1 px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddComplaint()}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>

                {/* Current Active Complaints List */}
                <div className="flex flex-wrap gap-2 min-h-[36px] p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                  {complaints.length > 0 ? (
                    complaints.map((item, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-slate-300 text-slate-800 text-xs font-medium rounded-lg shadow-2xs"
                      >
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveComplaint(idx)}
                          className="text-slate-400 hover:text-red-500 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400 italic">No complaints added yet.</span>
                  )}
                </div>

                {/* Quick suggestions */}
                <div>
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1.5 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Quick Common Complaints:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {COMMON_COMPLAINTS.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handleAddComplaint(item)}
                        className="text-[11px] px-2.5 py-1 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 border border-slate-200 rounded-md text-slate-600 transition-all"
                      >
                        + {item}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Initial Diagnosis / Inspection Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Initial Service Advisor Diagnosis & Work Scope Notes
                </label>
                <textarea
                  rows={3}
                  value={diagnosisNotes}
                  onChange={(e) => setDiagnosisNotes(e.target.value)}
                  placeholder="Enter initial check remarks, scratch/dent report, or specific mechanic instructions..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          )}

          {/* TAB 3: LABOR CHARGES & ESTIMATE */}
          {activeTab === 'labor' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Labor Charge Items</h3>
                  <p className="text-xs text-slate-500">Estimate standard operation hours and hourly billing rates</p>
                </div>
                <button
                  type="button"
                  onClick={handleAddLaborRow}
                  className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-lg border border-blue-200 flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Labor Row
                </button>
              </div>

              {/* Table of labor items */}
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Labor Operation Description</th>
                      <th className="py-2.5 px-3 font-semibold w-24 text-right">Hours</th>
                      <th className="py-2.5 px-3 font-semibold w-28 text-right">Rate / Hr ($)</th>
                      <th className="py-2.5 px-3 font-semibold w-28 text-right">Amount ($)</th>
                      <th className="py-2.5 px-3 w-10 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {laborItems.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            required
                            placeholder="e.g. Brake pad replacement & disc skimming"
                            value={item.description}
                            onChange={(e) => handleLaborChange(idx, 'description', e.target.value)}
                            className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded text-xs focus:ring-1 focus:ring-blue-500 font-medium"
                          />
                        </td>
                        <td className="py-2 px-3 text-right">
                          <input
                            type="number"
                            step="0.1"
                            min="0.1"
                            value={item.hours}
                            onChange={(e) => handleLaborChange(idx, 'hours', e.target.value)}
                            className="w-20 px-2 py-1.5 bg-white border border-slate-200 rounded text-xs text-right font-mono focus:ring-1 focus:ring-blue-500"
                          />
                        </td>
                        <td className="py-2 px-3 text-right">
                          <input
                            type="number"
                            step="1"
                            min="0"
                            value={item.hourly_rate}
                            onChange={(e) => handleLaborChange(idx, 'hourly_rate', e.target.value)}
                            className="w-24 px-2 py-1.5 bg-white border border-slate-200 rounded text-xs text-right font-mono focus:ring-1 focus:ring-blue-500"
                          />
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-slate-800">
                          ${(item.amount || 0).toFixed(2)}
                        </td>
                        <td className="py-2 px-3 text-center">
                          {laborItems.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveLaborRow(idx)}
                              className="text-slate-400 hover:text-red-500 transition-colors p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Dynamic Totals Breakdown */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex justify-between items-center text-xs">
                <div className="flex gap-4 items-center">
                  <div>
                    <label className="text-slate-500 block text-[11px] mb-1">Tax Rate (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="30"
                      value={taxRate}
                      onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                      className="w-20 px-2 py-1 bg-white border border-slate-300 rounded text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-500 block text-[11px] mb-1">Discount ($)</label>
                    <input
                      type="number"
                      min="0"
                      value={discount}
                      onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                      className="w-24 px-2 py-1 bg-white border border-slate-300 rounded text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="text-right space-y-1">
                  <div className="text-slate-500">
                    Labor Subtotal: <span className="font-mono font-bold text-slate-800">${laborTotal.toFixed(2)}</span>
                  </div>
                  <div className="text-slate-500">
                    Tax ({taxRate}%): <span className="font-mono text-slate-700">${estimatedTax.toFixed(2)}</span>
                  </div>
                  <div className="text-sm font-bold text-slate-900 border-t border-slate-300 pt-1">
                    Initial Estimate:{' '}
                    <span className="font-mono font-black text-blue-700 text-base">
                      ${estimatedGrandTotal.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Modal Footer */}
          <div className="border-t border-slate-200 pt-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {activeTab !== 'vehicle' && (
                <button
                  type="button"
                  onClick={() => setActiveTab(activeTab === 'labor' ? 'job_details' : 'vehicle')}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-colors"
                >
                  Back
                </button>
              )}
              {activeTab !== 'labor' && (
                <button
                  type="button"
                  onClick={() => setActiveTab(activeTab === 'vehicle' ? 'job_details' : 'labor')}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors"
                >
                  Continue
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-slate-600 hover:text-slate-900 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-2 transition-all disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Saving to Supabase...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Create Job Card Work Order
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
