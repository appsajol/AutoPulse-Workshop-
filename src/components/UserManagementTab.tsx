import React, { useState, useEffect } from 'react';
import { WorkshopUser, UserRole } from '../types/workshop';
import { workshopService } from '../lib/supabase';
import {
  Users,
  UserPlus,
  Shield,
  KeyRound,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  Phone,
  Mail,
  ShieldCheck,
  UserCheck,
  Lock,
  Search,
} from 'lucide-react';

interface UserManagementTabProps {
  currentUser: WorkshopUser | null;
  onRefreshData?: () => void;
}

export const UserManagementTab: React.FC<UserManagementTabProps> = ({ currentUser, onRefreshData }) => {
  const [users, setUsers] = useState<WorkshopUser[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<WorkshopUser | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('Service Advisor');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');

  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const list = await workshopService.getUsers();
      setUsers(list);
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingUser(null);
    setName('');
    setUsername('');
    setPassword('pass1234');
    setRole('Service Advisor');
    setPhone('');
    setEmail('');
    setStatus('active');
    setFormError(null);
    setIsAddModalOpen(true);
  };

  const openEditModal = (u: WorkshopUser) => {
    setEditingUser(u);
    setName(u.name);
    setUsername(u.username);
    setPassword(u.password || '');
    setRole(u.role);
    setPhone(u.phone || '');
    setEmail(u.email || '');
    setStatus(u.status);
    setFormError(null);
    setIsAddModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIsSubmitting(true);

    try {
      if (!name.trim() || !username.trim()) {
        throw new Error('Name and Username are required.');
      }
      if (!editingUser && !password.trim()) {
        throw new Error('Please enter a password for the new staff account.');
      }

      if (editingUser) {
        await workshopService.updateUser(editingUser.id, {
          name: name.trim(),
          username: username.trim(),
          role,
          phone: phone.trim(),
          email: email.trim(),
          status,
          ...(password.trim() ? { password: password.trim() } : {}),
        });
        setFormSuccess(`User "${username}" updated successfully!`);
      } else {
        await workshopService.addUser({
          name: name.trim(),
          username: username.trim(),
          password: password.trim(),
          role,
          phone: phone.trim(),
          email: email.trim() || `${username.toLowerCase()}@autopulse.workshop`,
          status,
        });

        // If newly created user has role Mechanic, register into technician roster
        if (role === 'Mechanic') {
          const mechs = await workshopService.getMechanics();
          const exists = mechs.some((m) => m.name.toLowerCase() === name.trim().toLowerCase());
          if (!exists) {
            await workshopService.addMechanic({
              name: name.trim(),
              specialty: 'Certified Automotive Technician',
              phone: phone.trim() || 'N/A',
              experience_years: 5,
              status: 'available',
            });
          }
        }

        setFormSuccess(`New staff account "${username}" created!`);
      }

      setIsAddModalOpen(false);
      loadUsers();
      if (onRefreshData) onRefreshData();
      setTimeout(() => setFormSuccess(null), 3000);
    } catch (err: any) {
      setFormError(err.message || 'Failed to save user account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteUser = async (u: WorkshopUser) => {
    if (u.is_main_admin || u.username.toLowerCase() === 'sajol') {
      alert('The Main Administrator (Sajol) cannot be deleted.');
      return;
    }

    if (confirm(`Are you sure you want to delete staff account "${u.name}" (${u.username})?`)) {
      try {
        await workshopService.deleteUser(u.id);
        loadUsers();
        if (onRefreshData) onRefreshData();
      } catch (err: any) {
        alert(err.message || 'Failed to delete user.');
      }
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = searchTerm.toLowerCase();
    return (
      u.name.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q) ||
      (u.phone || '').toLowerCase().includes(q)
    );
  });

  const getRoleBadge = (r: UserRole, isMainAdmin?: boolean) => {
    if (isMainAdmin) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-900 border border-purple-300">
          <Shield className="w-3 h-3 text-purple-600" /> Main Admin
        </span>
      );
    }

    switch (r) {
      case 'Admin':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-900 border border-blue-200">
            <ShieldCheck className="w-3 h-3 text-blue-600" /> Admin
          </span>
        );
      case 'Service Advisor':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800 border border-sky-200">
            Service Advisor
          </span>
        );
      case 'Mechanic':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
            Mechanic
          </span>
        );
      case 'Storekeeper':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            Storekeeper
          </span>
        );
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-600" />
            Internal Staff & User Access Management
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Private system: Public registration is closed. Only Admins can create and authorize employee accounts.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold shadow-xs transition-colors shrink-0 cursor-pointer"
        >
          <UserPlus className="w-3.5 h-3.5" />
          Add Staff User
        </button>
      </div>

      {formSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{formSuccess}</span>
        </div>
      )}

      {/* Search and Filters */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          placeholder="Search by staff name, username, or role..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Users Table */}
      <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
            <tr>
              <th className="py-2.5 px-3">Staff Member</th>
              <th className="py-2.5 px-3">Username</th>
              <th className="py-2.5 px-3">Role</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3">Contact</th>
              <th className="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredUsers.map((u) => {
              const isMainAdmin = u.is_main_admin || u.username.toLowerCase() === 'sajol';

              return (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  {/* Name */}
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      {u.name}
                      {isMainAdmin && (
                        <span className="text-[9px] font-bold bg-amber-100 text-amber-800 px-1 py-0.2 rounded border border-amber-300">
                          OWNER
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400">{u.email}</div>
                  </td>

                  {/* Username */}
                  <td className="py-2.5 px-3 font-mono font-bold text-blue-700">
                    {u.username}
                  </td>

                  {/* Role */}
                  <td className="py-2.5 px-3">
                    {getRoleBadge(u.role, isMainAdmin)}
                  </td>

                  {/* Status */}
                  <td className="py-2.5 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        u.status === 'active'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>

                  {/* Contact */}
                  <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px]">
                    {u.phone || '—'}
                  </td>

                  {/* Actions */}
                  <td className="py-2.5 px-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => openEditModal(u)}
                        title="Edit User Credentials"
                        className="p-1 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      {!isMainAdmin && (
                        <button
                          onClick={() => handleDeleteUser(u)}
                          title="Delete User"
                          className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* MODAL: ADD / EDIT USER */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden text-slate-900">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-blue-400" />
                {editingUser ? `Edit Staff Account (${editingUser.username})` : 'Add New Staff User Account'}
              </h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="p-6 space-y-3.5 text-xs">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Staff Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Tanvir Rahman"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Username (Login ID) *</label>
                  <input
                    type="text"
                    required
                    disabled={editingUser?.is_main_admin || editingUser?.username.toLowerCase() === 'sajol'}
                    placeholder="e.g. tanvir_tech"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {editingUser ? 'New Password (Optional)' : 'Password *'}
                  </label>
                  <input
                    type="text"
                    placeholder={editingUser ? 'Leave blank to keep' : 'Set login password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Assigned Role</label>
                  <select
                    value={role}
                    disabled={editingUser?.is_main_admin || editingUser?.username.toLowerCase() === 'sajol'}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold disabled:opacity-50"
                  >
                    <option value="Admin">Admin (Full Access)</option>
                    <option value="Service Advisor">Service Advisor</option>
                    <option value="Mechanic">Mechanic / Technician</option>
                    <option value="Storekeeper">Inventory Storekeeper</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Account Status</label>
                  <select
                    value={status}
                    disabled={editingUser?.is_main_admin || editingUser?.username.toLowerCase() === 'sajol'}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-semibold disabled:opacity-50"
                  >
                    <option value="active">Active (Can Login)</option>
                    <option value="inactive">Inactive (Suspended)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    placeholder="+1 (555) 000-0000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    placeholder="staff@autopulse.workshop"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-xl hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-xs"
                >
                  {isSubmitting ? 'Saving...' : editingUser ? 'Update Account' : 'Create Staff User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
