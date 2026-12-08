import React, { useState } from 'react';
import { Part, PartCategory } from '../types/workshop';
import { workshopService } from '../lib/supabase';
import {
  Boxes,
  Plus,
  Search,
  Filter,
  AlertTriangle,
  Edit2,
  Trash2,
  ArrowUpDown,
  ShieldAlert,
  CheckCircle,
  PlusCircle,
  X,
  TrendingDown,
  Layers,
  MapPin,
  DollarSign,
} from 'lucide-react';

interface InventoryMasterProps {
  parts: Part[];
  onRefresh: () => void;
  onSelectIssueToJobCard?: (part: Part) => void;
}

const CATEGORIES: PartCategory[] = [
  'Filters & Fluids',
  'Braking',
  'Engine',
  'Electrical',
  'Suspension',
  'Cooling',
  'Transmission',
  'Body & Lighting',
];

export const InventoryMaster: React.FC<InventoryMasterProps> = ({ parts, onRefresh, onSelectIssueToJobCard }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingPart, setEditingPart] = useState<Part | null>(null);
  const [stockAdjustPart, setStockAdjustPart] = useState<Part | null>(null);
  const [adjustQty, setAdjustQty] = useState<number>(10);
  const [adjustReason, setAdjustReason] = useState<string>('Supplier Shipment Receipt');

  // Form State for Add / Edit
  const [itemCode, setItemCode] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<PartCategory>('Filters & Fluids');
  const [binLocation, setBinLocation] = useState('Shelf A-01');
  const [unitOfMeasure, setUnitOfMeasure] = useState('Piece');
  const [minStock, setMinStock] = useState<number>(5);
  const [reorderLevel, setReorderLevel] = useState<number>(10);
  const [maxStock, setMaxStock] = useState<number>(50);
  const [currentStock, setCurrentStock] = useState<number>(20);
  const [purchasePrice, setPurchasePrice] = useState<number>(10.0);
  const [unitPrice, setUnitPrice] = useState<number>(22.0);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filter parts
  const filteredParts = parts.filter((part) => {
    const matchesSearch =
      part.item_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      part.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      part.bin_location.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = selectedCategory === 'ALL' || part.category === selectedCategory;
    const matchesLowStock = !showLowStockOnly || part.current_stock <= part.reorder_level;

    return matchesSearch && matchesCategory && matchesLowStock;
  });

  // KPI Metrics
  const totalValuation = parts.reduce((sum, p) => sum + p.current_stock * p.purchase_price, 0);
  const totalSellingValuation = parts.reduce((sum, p) => sum + p.current_stock * p.unit_price, 0);
  const lowStockCount = parts.filter((p) => p.current_stock <= p.reorder_level).length;
  const outOfStockCount = parts.filter((p) => p.current_stock === 0).length;

  const openAddModal = () => {
    setEditingPart(null);
    setItemCode(`PRT-${Date.now().toString().slice(-4)}`);
    setDescription('');
    setCategory('Filters & Fluids');
    setBinLocation('Shelf A-01');
    setUnitOfMeasure('Piece');
    setMinStock(5);
    setReorderLevel(10);
    setMaxStock(60);
    setCurrentStock(15);
    setPurchasePrice(12.0);
    setUnitPrice(25.0);
    setFormError(null);
    setIsAddModalOpen(true);
  };

  const openEditModal = (part: Part) => {
    setEditingPart(part);
    setItemCode(part.item_code);
    setDescription(part.description);
    setCategory(part.category);
    setBinLocation(part.bin_location);
    setUnitOfMeasure(part.unit_of_measure);
    setMinStock(part.min_stock);
    setReorderLevel(part.reorder_level);
    setMaxStock(part.max_stock);
    setCurrentStock(part.current_stock);
    setPurchasePrice(part.purchase_price);
    setUnitPrice(part.unit_price);
    setFormError(null);
    setIsAddModalOpen(true);
  };

  const handleSavePart = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIsSubmitting(true);

    try {
      if (!itemCode.trim() || !description.trim()) {
        throw new Error('Please fill in Item Code and Description');
      }

      if (editingPart) {
        await workshopService.updatePart(editingPart.id, {
          item_code: itemCode.trim().toUpperCase(),
          description: description.trim(),
          category,
          bin_location: binLocation.trim(),
          unit_of_measure: unitOfMeasure,
          min_stock: minStock,
          reorder_level: reorderLevel,
          max_stock: maxStock,
          current_stock: currentStock,
          purchase_price: purchasePrice,
          unit_price: unitPrice,
        });
      } else {
        // Check duplicate code
        if (parts.some((p) => p.item_code.toUpperCase() === itemCode.trim().toUpperCase())) {
          throw new Error(`Part code "${itemCode}" already exists in Master catalog`);
        }

        await workshopService.addPart({
          item_code: itemCode.trim().toUpperCase(),
          description: description.trim(),
          category,
          bin_location: binLocation.trim(),
          unit_of_measure: unitOfMeasure,
          min_stock: minStock,
          reorder_level: reorderLevel,
          max_stock: maxStock,
          current_stock: currentStock,
          purchase_price: purchasePrice,
          unit_price: unitPrice,
        });
      }

      setIsAddModalOpen(false);
      onRefresh();
    } catch (err: any) {
      setFormError(err.message || 'Failed to save part');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePart = async (id: string, code: string) => {
    if (confirm(`Are you sure you want to delete "${code}" from Parts Master catalog?`)) {
      try {
        await workshopService.deletePart(id);
        onRefresh();
      } catch (err) {
        console.error('Failed to delete part:', err);
      }
    }
  };

  const handleStockAdjustmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockAdjustPart) return;

    try {
      await workshopService.adjustStock(stockAdjustPart.id, adjustQty, adjustReason);
      setStockAdjustPart(null);
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed to adjust stock');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Boxes className="w-6 h-6 text-blue-600" />
            Parts Master & Live Inventory
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Supabase catalog of spare parts, storage bins, pricing, reorder thresholds, and live inventory levels
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-xs transition-all shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Part to Master
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
          <span className="text-slate-400 text-xs font-semibold block mb-1">Catalog Items</span>
          <div className="text-2xl font-black text-slate-900 font-mono">{parts.length}</div>
          <span className="text-[11px] text-slate-500 mt-1 block">Active Master SKUs</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
          <span className="text-slate-400 text-xs font-semibold block mb-1">Total Units in Stock</span>
          <div className="text-2xl font-black text-blue-700 font-mono">
            {parts.reduce((sum, p) => sum + p.current_stock, 0).toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-500 mt-1 block">Across all workshop bins</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs">
          <span className="text-slate-400 text-xs font-semibold block mb-1">Inventory Valuation</span>
          <div className="text-2xl font-black text-slate-900 font-mono">
            ${totalValuation.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <span className="text-[11px] text-emerald-600 font-medium mt-1 block">
            Retail Val: ${totalSellingValuation.toFixed(2)}
          </span>
        </div>

        <div
          onClick={() => setShowLowStockOnly(!showLowStockOnly)}
          className={`border rounded-2xl p-4 shadow-2xs cursor-pointer transition-all ${
            lowStockCount > 0
              ? showLowStockOnly
                ? 'bg-amber-100 border-amber-300 ring-2 ring-amber-400'
                : 'bg-amber-50/70 border-amber-200 hover:bg-amber-100/70'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-amber-800 text-xs font-bold block mb-1">Low Stock Alerts</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-700 font-mono">{lowStockCount}</div>
          <span className="text-[11px] text-amber-800 mt-1 block underline font-medium">
            {showLowStockOnly ? 'Showing Low Stock Only (Click to Reset)' : 'Click to filter reorder items'}
          </span>
        </div>
      </div>

      {/* Search and Category Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search SKU code, description, bin..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
          />
        </div>

        {/* Category Chips */}
        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          <button
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              selectedCategory === 'ALL'
                ? 'bg-slate-900 text-white font-bold shadow-2xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Categories
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                selectedCategory === cat
                  ? 'bg-blue-600 text-white font-bold shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Parts Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
              <tr>
                <th className="py-3 px-4">Item Code</th>
                <th className="py-3 px-4">Description & Category</th>
                <th className="py-3 px-4">Bin Location</th>
                <th className="py-3 px-4 text-center">Live Stock</th>
                <th className="py-3 px-4 text-center">Thresholds</th>
                <th className="py-3 px-4 text-right">Cost Price</th>
                <th className="py-3 px-4 text-right">Selling Price</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredParts.length > 0 ? (
                filteredParts.map((part) => {
                  const isOutOfStock = part.current_stock === 0;
                  const isCritical = part.current_stock <= part.min_stock;
                  const isReorder = part.current_stock <= part.reorder_level;

                  return (
                    <tr key={part.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Code */}
                      <td className="py-3 px-4">
                        <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded border border-blue-200">
                          {part.item_code}
                        </span>
                      </td>

                      {/* Description & Category */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 text-xs">{part.description}</div>
                        <span className="inline-block text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded mt-1">
                          {part.category}
                        </span>
                      </td>

                      {/* Bin Location */}
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 font-mono text-slate-700 bg-slate-100 px-2 py-0.5 rounded text-xs border border-slate-200">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          {part.bin_location}
                        </span>
                      </td>

                      {/* Live Stock Level */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex flex-col items-center">
                          <span
                            className={`font-mono font-black text-sm px-2.5 py-0.5 rounded-full ${
                              isOutOfStock
                                ? 'bg-red-100 text-red-800 font-bold border border-red-200'
                                : isCritical
                                ? 'bg-red-50 text-red-700 font-bold border border-red-200 animate-pulse'
                                : isReorder
                                ? 'bg-amber-100 text-amber-800 font-bold border border-amber-200'
                                : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            }`}
                          >
                            {part.current_stock} {part.unit_of_measure}
                          </span>
                          {isReorder && (
                            <span className="text-[10px] text-amber-700 font-bold mt-0.5">
                              {isOutOfStock ? 'OUT OF STOCK' : 'REORDER NOW'}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Thresholds */}
                      <td className="py-3 px-4 text-center text-slate-500 font-mono text-[11px]">
                        Min: {part.min_stock} • Reorder: {part.reorder_level} • Max: {part.max_stock}
                      </td>

                      {/* Cost */}
                      <td className="py-3 px-4 text-right font-mono text-slate-600">
                        ${part.purchase_price.toFixed(2)}
                      </td>

                      {/* Selling Price */}
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                        ${part.unit_price.toFixed(2)}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          {/* Quick Receive/Adjust Stock */}
                          <button
                            onClick={() => {
                              setStockAdjustPart(part);
                              setAdjustQty(10);
                            }}
                            title="Quick Stock Receive / Adjust"
                            className="px-2 py-1 text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded transition-colors"
                          >
                            + Stock
                          </button>

                          {/* Edit Part */}
                          <button
                            onClick={() => openEditModal(part)}
                            title="Edit Part Master"
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete Part */}
                          <button
                            onClick={() => handleDeletePart(part.id, part.item_code)}
                            title="Delete SKU"
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    <Boxes className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                    <p className="font-medium">No parts found matching filter criteria.</p>
                    <button onClick={openAddModal} className="mt-2 text-xs text-blue-600 hover:underline font-semibold">
                      + Add a new Part to Master catalog
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: ADD / EDIT PART */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Boxes className="w-4 h-4 text-blue-400" />
                {editingPart ? 'Edit Part Master SKU' : 'Add New Item to Parts Master'}
              </h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePart} className="p-6 space-y-4 text-xs">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Item Code / SKU *</label>
                  <input
                    type="text"
                    required
                    value={itemCode}
                    onChange={(e) => setItemCode(e.target.value.toUpperCase())}
                    placeholder="e.g. BRK-PAD-101"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-xs uppercase focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as PartCategory)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Item Description *</label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Brembo Front High-Carbon Brake Rotors (Pair)"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Bin Location</label>
                  <input
                    type="text"
                    required
                    value={binLocation}
                    onChange={(e) => setBinLocation(e.target.value)}
                    placeholder="e.g. Rack C-04 / Shelf 2"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit of Measure</label>
                  <select
                    value={unitOfMeasure}
                    onChange={(e) => setUnitOfMeasure(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Piece">Piece / Each</option>
                    <option value="Set">Set / Pair</option>
                    <option value="Bottle">Bottle (1 Qt / 1L)</option>
                    <option value="Liters">Liters</option>
                    <option value="Box">Box (Pack)</option>
                  </select>
                </div>
              </div>

              {/* Stock Thresholds */}
              <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-100">
                <div>
                  <label className="block font-medium text-slate-600 mb-1">Min Stock</label>
                  <input
                    type="number"
                    min={0}
                    value={minStock}
                    onChange={(e) => setMinStock(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-600 mb-1">Reorder Level</label>
                  <input
                    type="number"
                    min={0}
                    value={reorderLevel}
                    onChange={(e) => setReorderLevel(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-600 mb-1">Max Stock</label>
                  <input
                    type="number"
                    min={1}
                    value={maxStock}
                    onChange={(e) => setMaxStock(parseInt(e.target.value, 10) || 50)}
                    className="w-full px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-600 mb-1">Current Stock</label>
                  <input
                    type="number"
                    min={0}
                    value={currentStock}
                    onChange={(e) => setCurrentStock(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-2 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono font-bold text-blue-700"
                  />
                </div>
              </div>

              {/* Pricing */}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Purchase Cost ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Selling Price ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-xs text-slate-900"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-xs transition-colors"
                >
                  {isSubmitting ? 'Saving...' : editingPart ? 'Update SKU' : 'Save to Parts Master'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: STOCK ADJUSTMENT */}
      {stockAdjustPart && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-sm">Quick Stock Adjustment</h3>
              <button onClick={() => setStockAdjustPart(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleStockAdjustmentSubmit} className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="font-mono font-bold text-blue-700 block">{stockAdjustPart.item_code}</span>
                <span className="font-medium text-slate-800">{stockAdjustPart.description}</span>
                <div className="mt-2 text-slate-500 flex justify-between">
                  <span>Current Physical Count:</span>
                  <span className="font-bold font-mono text-slate-900">
                    {stockAdjustPart.current_stock} {stockAdjustPart.unit_of_measure}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Adjustment Quantity (+ or -)</label>
                <input
                  type="number"
                  required
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(parseInt(e.target.value, 10) || 0)}
                  placeholder="e.g. +10 or -2"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-sm"
                />
                <span className="text-[11px] text-slate-400 block mt-1">
                  New resulting stock level will be:{' '}
                  <strong className="text-slate-900">
                    {Math.max(0, stockAdjustPart.current_stock + adjustQty)} {stockAdjustPart.unit_of_measure}
                  </strong>
                </span>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Audit Reason / Note</label>
                <select
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl mb-2"
                >
                  <option value="Supplier Shipment Receipt">Supplier Shipment Receipt</option>
                  <option value="Physical Cycle Count Reconciliation">Physical Cycle Count Reconciliation</option>
                  <option value="Damaged / Scrapped in Warehouse">Damaged / Scrapped in Warehouse</option>
                  <option value="Customer Return back to Stock">Customer Return back to Stock</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStockAdjustPart(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-xs"
                >
                  Apply Stock Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
