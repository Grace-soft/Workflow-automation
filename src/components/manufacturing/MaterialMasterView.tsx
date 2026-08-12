import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Search, Edit, Trash2, CheckCircle2, XCircle, AlertCircle, Box, RefreshCw } from 'lucide-react';
import { Material, MaterialType } from '../../types';

interface MaterialMasterViewProps {
  onNavigate?: (view: string) => void;
}

export function MaterialMasterView({ onNavigate }: MaterialMasterViewProps) {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modal & Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    materialCode: '',
    materialName: '',
    materialType: 'Raw Material' as MaterialType,
    category: 'Metals',
    unit: 'Kg',
    hsnCode: '',
    purchaseRate: 0,
    supplier: '',
    reorderLevel: 100,
    status: 'Active' as 'Active' | 'Inactive'
  });

  useEffect(() => {
    fetchMaterials();
  }, []);

  const fetchMaterials = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/mfg/materials');
      if (res.ok) {
        const data = await res.json();
        setMaterials(data);
      } else {
        setError('Failed to fetch Material Master items.');
      }
    } catch (err) {
      setError('Error connecting to backend server.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddModal = () => {
    setEditingMaterial(null);
    setFormError(null);
    setFormData({
      materialCode: `RM-MAT-${Math.floor(100 + Math.random() * 900)}`,
      materialName: '',
      materialType: 'Raw Material',
      category: 'Metals',
      unit: 'Kg',
      hsnCode: '',
      purchaseRate: 0,
      supplier: '',
      reorderLevel: 100,
      status: 'Active'
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (material: Material) => {
    setEditingMaterial(material);
    setFormError(null);
    setFormData({
      materialCode: material.materialCode,
      materialName: material.materialName,
      materialType: material.materialType,
      category: material.category || 'General',
      unit: material.unit,
      hsnCode: material.hsnCode || '',
      purchaseRate: material.purchaseRate || 0,
      supplier: material.supplier || '',
      reorderLevel: material.reorderLevel || 0,
      status: material.status || (material.isActive ? 'Active' : 'Inactive')
    });
    setIsModalOpen(true);
  };

  const handleToggleStatus = async (material: Material) => {
    const newStatus = material.status === 'Active' ? 'Inactive' : 'Active';
    try {
      const res = await fetch(`/api/mfg/materials/${material.id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });

      if (res.ok) {
        const updated = await res.json();
        setMaterials(prev => prev.map(m => m.id === updated.id ? updated : m));
        setSuccessMessage(`Material "${updated.materialCode}" set to ${newStatus}.`);
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to update material status.');
      }
    } catch (err) {
      alert('Error updating status.');
    }
  };

  const handleDeleteMaterial = async (id: string, code: string) => {
    if (!confirm(`Are you sure you want to delete material "${code}"?`)) return;

    try {
      const res = await fetch(`/api/mfg/materials/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setMaterials(prev => prev.filter(m => m.id !== id));
        setSuccessMessage(`Material "${code}" deleted successfully.`);
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to delete material.');
      }
    } catch (err) {
      alert('Error deleting material.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Validation
    if (!formData.materialCode.trim()) {
      setFormError('Material Code is required');
      return;
    }
    if (!formData.materialName.trim()) {
      setFormError('Material Name is required');
      return;
    }
    if (!formData.unit.trim()) {
      setFormError('Unit is required');
      return;
    }

    // Client-side duplicate code check
    const dup = materials.find(
      m => m.materialCode.toLowerCase() === formData.materialCode.trim().toLowerCase() && m.id !== editingMaterial?.id
    );
    if (dup) {
      setFormError(`Material Code "${formData.materialCode.trim()}" already exists`);
      return;
    }

    setSubmitting(true);
    try {
      const url = editingMaterial ? `/api/mfg/materials/${editingMaterial.id}` : '/api/mfg/materials';
      const method = editingMaterial ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        const saved: Material = await res.json();
        if (editingMaterial) {
          setMaterials(prev => prev.map(m => m.id === saved.id ? saved : m));
          setSuccessMessage(`Material "${saved.materialCode}" updated successfully.`);
        } else {
          setMaterials(prev => [saved, ...prev]);
          setSuccessMessage(`Material "${saved.materialCode}" created successfully.`);
        }
        setIsModalOpen(false);
        setTimeout(() => setSuccessMessage(null), 3500);
      } else {
        const errJson = await res.json();
        setFormError(errJson.error || 'Failed to save material record.');
      }
    } catch (err) {
      setFormError('Server error while saving material.');
    } finally {
      setSubmitting(false);
    }
  };

  // Filtered materials
  const filteredMaterials = useMemo(() => {
    return materials.filter(m => {
      const matchSearch = 
        m.materialCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.materialName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (m.category && m.category.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (m.supplier && m.supplier.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchType = typeFilter === 'ALL' || m.materialType === typeFilter;
      const matchStatus = statusFilter === 'ALL' || m.status === statusFilter;

      return matchSearch && matchType && matchStatus;
    });
  }, [materials, searchTerm, typeFilter, statusFilter]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800 text-white shadow-lg">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider mb-1">
            <span className="cursor-pointer hover:underline" onClick={() => onNavigate?.('masters')}>Masters</span>
            <span>/</span>
            <span className="text-white">Material Master</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight">Material Master</h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage raw materials, packaging supplies, and consumables required for production.
          </p>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition shadow-md shadow-amber-500/20"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add Material</span>
        </button>
      </div>

      {/* Toast Notification */}
      {successMessage && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-400 text-xs font-bold flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs font-bold flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={fetchMaterials} className="underline text-xs font-bold">Retry</button>
        </div>
      )}

      {/* Top Search and Filters Area */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search Material..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white text-xs pl-9 pr-3 py-2 rounded-lg focus:border-amber-500 outline-none"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value)}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white text-xs px-3 py-2 rounded-lg outline-none font-medium"
          >
            <option value="ALL">All Material Types</option>
            <option value="Raw Material">Raw Material</option>
            <option value="Packing Material">Packing Material</option>
            <option value="Consumable">Consumable</option>
          </select>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white text-xs px-3 py-2 rounded-lg outline-none font-medium"
          >
            <option value="ALL">All Status</option>
            <option value="Active">Active Only</option>
            <option value="Inactive">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Material List Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <RefreshCw className="w-6 h-6 text-amber-500 animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-500 font-semibold">Loading Material Master items...</p>
          </div>
        ) : filteredMaterials.length === 0 ? (
          <div className="p-12 text-center">
            <Box className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No materials found</p>
            <p className="text-xs text-slate-500 mt-1">Try resetting your search or add a new material.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-950/80 text-slate-700 dark:text-slate-300 font-bold uppercase border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="p-3.5">Code</th>
                  <th className="p-3.5">Material Name</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Unit</th>
                  <th className="p-3.5">Supplier</th>
                  <th className="p-3.5 text-right">Purchase Rate</th>
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60 font-medium">
                {filteredMaterials.map(m => (
                  <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                    <td className="p-3.5 font-bold font-mono text-amber-600 dark:text-amber-400">
                      {m.materialCode}
                    </td>
                    <td className="p-3.5 font-bold text-slate-900 dark:text-white">
                      {m.materialName}
                      <span className="block text-[10px] text-slate-500 font-normal">{m.materialType}</span>
                    </td>
                    <td className="p-3.5 text-slate-700 dark:text-slate-300">{m.category || 'General'}</td>
                    <td className="p-3.5 font-semibold text-slate-800 dark:text-slate-200">{m.unit}</td>
                    <td className="p-3.5 text-slate-700 dark:text-slate-300">{m.supplier || '—'}</td>
                    <td className="p-3.5 text-right font-bold text-slate-900 dark:text-white">
                      ${Number(m.purchaseRate || 0).toFixed(2)}
                    </td>
                    <td className="p-3.5 text-center">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        m.status === 'Active'
                          ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                          : 'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                      }`}>
                        {m.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleToggleStatus(m)}
                          className={`px-2 py-1 text-[10px] font-bold rounded-lg border transition ${
                            m.status === 'Active'
                              ? 'bg-rose-500/10 text-rose-400 border-rose-500/20 hover:bg-rose-500/20'
                              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                          }`}
                          title="Activate / Deactivate"
                        >
                          {m.status === 'Active' ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          onClick={() => handleOpenEditModal(m)}
                          className="p-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg transition"
                          title="Edit Material"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteMaterial(m.id, m.materialCode)}
                          className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-lg transition"
                          title="Delete Material"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Material Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <h2 className="text-base font-black flex items-center gap-2">
                <Box className="w-4 h-4 text-amber-400" />
                <span>{editingMaterial ? 'Edit Material Record' : 'Add New Material'}</span>
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
              {formError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Material Code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.materialCode}
                    onChange={e => setFormData({ ...formData, materialCode: e.target.value })}
                    placeholder="e.g. RM-STEEL-01"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white p-2.5 rounded-xl font-mono font-bold focus:border-amber-500 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Material Type
                  </label>
                  <select
                    value={formData.materialType}
                    onChange={e => setFormData({ ...formData, materialType: e.target.value as MaterialType })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white p-2.5 rounded-xl font-medium focus:border-amber-500 outline-none"
                  >
                    <option value="Raw Material">Raw Material</option>
                    <option value="Packing Material">Packing Material</option>
                    <option value="Consumable">Consumable</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Material Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.materialName}
                  onChange={e => setFormData({ ...formData, materialName: e.target.value })}
                  placeholder="e.g. Cold Rolled Steel Sheet 2mm"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white p-2.5 rounded-xl font-medium focus:border-amber-500 outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={formData.category}
                    onChange={e => setFormData({ ...formData, category: e.target.value })}
                    placeholder="e.g. Metals, Packaging"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white p-2.5 rounded-xl font-medium focus:border-amber-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Unit (UOM) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.unit}
                    onChange={e => setFormData({ ...formData, unit: e.target.value })}
                    placeholder="e.g. Kg, Nos, Liters, Meters"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white p-2.5 rounded-xl font-medium focus:border-amber-500 outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    HSN Code
                  </label>
                  <input
                    type="text"
                    value={formData.hsnCode}
                    onChange={e => setFormData({ ...formData, hsnCode: e.target.value })}
                    placeholder="e.g. 72091600"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white p-2.5 rounded-xl font-medium focus:border-amber-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Purchase Rate ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.purchaseRate}
                    onChange={e => setFormData({ ...formData, purchaseRate: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white p-2.5 rounded-xl font-medium focus:border-amber-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Supplier Name
                  </label>
                  <input
                    type="text"
                    value={formData.supplier}
                    onChange={e => setFormData({ ...formData, supplier: e.target.value })}
                    placeholder="e.g. Apex Steel Ltd"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white p-2.5 rounded-xl font-medium focus:border-amber-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Reorder Level
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.reorderLevel}
                    onChange={e => setFormData({ ...formData, reorderLevel: parseInt(e.target.value) || 0 })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white p-2.5 rounded-xl font-medium focus:border-amber-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Status
                </label>
                <select
                  value={formData.status}
                  onChange={e => setFormData({ ...formData, status: e.target.value as 'Active' | 'Inactive' })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white p-2.5 rounded-xl font-medium focus:border-amber-500 outline-none"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl transition shadow-md shadow-amber-500/20 disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editingMaterial ? 'Update Material' : 'Save Material'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
