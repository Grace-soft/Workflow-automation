import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, Search, Edit, Trash2, Play, CheckCircle2, XCircle, 
  AlertCircle, Calendar, RefreshCw, Layers, Eye, PlusCircle, Trash
} from 'lucide-react';
import { ProductionPlan, Product, Material, ProductionPlanPriority, ProductionPlanStatus, RequiredMaterialItem } from '../../types';

interface ProductionPlanViewProps {
  onNavigate?: (view: string) => void;
}

export function ProductionPlanView({ onNavigate }: ProductionPlanViewProps) {
  const [plans, setPlans] = useState<ProductionPlan[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modal & Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<ProductionPlan | null>(null);
  const [viewingPlan, setViewingPlan] = useState<ProductionPlan | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    productId: '',
    productCode: '',
    productName: '',
    plannedQuantity: 100,
    unit: '',
    requiredDate: '',
    priority: 'Normal' as ProductionPlanPriority,
    remarks: '',
    planDate: new Date().toISOString().split('T')[0],
    materialsRequired: [] as RequiredMaterialItem[]
  });

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [plansRes, prdRes, matRes] = await Promise.all([
        fetch('/api/mfg/production-plans'),
        fetch('/api/mfg/products'),
        fetch('/api/mfg/materials')
      ]);

      if (plansRes.ok) setPlans(await plansRes.json());
      if (prdRes.ok) setProducts(await prdRes.json());
      if (matRes.ok) setMaterials(await matRes.json());
    } catch (err) {
      setError('Error loading Production Plan dataset.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddModal = () => {
    setEditingPlan(null);
    setFormError(null);
    const defaultPrd = products.find(p => (p.status || (p.isActive ? 'Active' : 'Inactive')) === 'Active');
    
    // Default required date to 7 days from now
    const targetDate = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];

    setFormData({
      productId: defaultPrd ? defaultPrd.id : '',
      productCode: defaultPrd ? defaultPrd.productCode : '',
      productName: defaultPrd ? (defaultPrd.name || defaultPrd.productName || '') : '',
      plannedQuantity: 100,
      unit: defaultPrd ? (defaultPrd.unit || defaultPrd.uom || 'Units') : 'Units',
      requiredDate: targetDate,
      priority: 'Normal',
      remarks: '',
      planDate: new Date().toISOString().split('T')[0],
      materialsRequired: []
    });
    setIsModalOpen(true);
  };

  const handleProductSelect = (selectedProductId: string) => {
    const selPrd = products.find(p => p.id === selectedProductId);
    if (selPrd) {
      setFormData(prev => ({
        ...prev,
        productId: selPrd.id,
        productCode: selPrd.productCode,
        productName: selPrd.name || selPrd.productName || '',
        unit: selPrd.unit || selPrd.uom || 'Units'
      }));
    } else {
      setFormData(prev => ({ ...prev, productId: selectedProductId, unit: '' }));
    }
  };

  const handleOpenEditModal = (plan: ProductionPlan) => {
    setEditingPlan(plan);
    setFormError(null);
    setFormData({
      productId: plan.productId,
      productCode: plan.productCode,
      productName: plan.productName,
      plannedQuantity: plan.plannedQuantity,
      unit: plan.unit,
      requiredDate: plan.requiredDate,
      priority: plan.priority,
      remarks: plan.remarks || '',
      planDate: plan.planDate || new Date().toISOString().split('T')[0],
      materialsRequired: plan.materialsRequired ? [...plan.materialsRequired] : []
    });
    setIsModalOpen(true);
  };

  const handleAddMaterialItem = () => {
    const activeMat = materials.find(m => (m.status || (m.isActive ? 'Active' : 'Inactive')) === 'Active');
    if (!activeMat) {
      alert('Please create active materials in Material Master first.');
      return;
    }
    const newItem: RequiredMaterialItem = {
      id: 'req-mat-' + Date.now() + '-' + Math.random().toString(36).substring(2, 5),
      materialId: activeMat.id,
      materialCode: activeMat.materialCode,
      materialName: activeMat.materialName,
      requiredQuantity: 10,
      unit: activeMat.unit
    };
    setFormData(prev => ({
      ...prev,
      materialsRequired: [...prev.materialsRequired, newItem]
    }));
  };

  const handleUpdateMaterialItem = (id: string, field: keyof RequiredMaterialItem, val: any) => {
    setFormData(prev => ({
      ...prev,
      materialsRequired: prev.materialsRequired.map(item => {
        if (item.id !== id) return item;

        if (field === 'materialId') {
          const selMat = materials.find(m => m.id === val);
          if (selMat) {
            return {
              ...item,
              materialId: selMat.id,
              materialCode: selMat.materialCode,
              materialName: selMat.materialName,
              unit: selMat.unit
            };
          }
        }
        return { ...item, [field]: val };
      })
    }));
  };

  const handleRemoveMaterialItem = (id: string) => {
    setFormData(prev => ({
      ...prev,
      materialsRequired: prev.materialsRequired.filter(item => item.id !== id)
    }));
  };

  const handleUpdateStatus = async (plan: ProductionPlan, newStatus: ProductionPlanStatus) => {
    try {
      const res = await fetch(`/api/mfg/production-plans/${plan.id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });

      if (res.ok) {
        const updated = await res.json();
        setPlans(prev => prev.map(p => p.id === updated.id ? updated : p));
        setSuccessMessage(`Production Plan "${plan.planNo}" status set to ${newStatus}.`);
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to update plan status.');
      }
    } catch (err) {
      alert('Error changing plan status.');
    }
  };

  const handleDeletePlan = async (id: string, planNo: string) => {
    if (!confirm(`Are you sure you want to delete Production Plan "${planNo}"?`)) return;

    try {
      const res = await fetch(`/api/mfg/production-plans/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setPlans(prev => prev.filter(p => p.id !== id));
        setSuccessMessage(`Production Plan "${planNo}" deleted successfully.`);
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to delete production plan.');
      }
    } catch (err) {
      alert('Error deleting production plan.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.productId) {
      setFormError('Product is required.');
      return;
    }
    if (formData.plannedQuantity <= 0 || isNaN(formData.plannedQuantity)) {
      setFormError('Quantity must be greater than zero.');
      return;
    }
    if (!formData.requiredDate) {
      setFormError('Required Date is required.');
      return;
    }

    setSubmitting(true);
    try {
      const url = editingPlan ? `/api/mfg/production-plans/${editingPlan.id}` : '/api/mfg/production-plans';
      const method = editingPlan ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        const saved: ProductionPlan = await res.json();
        if (editingPlan) {
          setPlans(prev => prev.map(p => p.id === saved.id ? saved : p));
          setSuccessMessage(`Production Plan "${saved.planNo}" updated successfully.`);
        } else {
          setPlans(prev => [saved, ...prev]);
          setSuccessMessage(`Production Plan "${saved.planNo}" created successfully.`);
        }
        setIsModalOpen(false);
        setTimeout(() => setSuccessMessage(null), 3500);
      } else {
        const errJson = await res.json();
        setFormError(errJson.error || 'Failed to save production plan.');
      }
    } catch (err) {
      setFormError('Server error while saving production plan.');
    } finally {
      setSubmitting(false);
    }
  };

  // Filtered plans
  const filteredPlans = useMemo(() => {
    return plans.filter(p => {
      const matchSearch =
        p.planNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.productCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.productName.toLowerCase().includes(searchTerm.toLowerCase());

      const matchStatus = statusFilter === 'ALL' || p.status === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [plans, searchTerm, statusFilter]);

  const getPriorityBadgeClass = (priority: ProductionPlanPriority) => {
    switch (priority) {
      case 'Urgent': return 'bg-rose-500/10 text-rose-500 border-rose-500/20';
      case 'High': return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      case 'Normal': return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'Low': return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  const getStatusBadgeClass = (status: ProductionPlanStatus) => {
    switch (status) {
      case 'Completed': return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
      case 'In Progress': return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
      case 'Planned': return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
      case 'Draft': return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
      case 'Cancelled': return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800 text-white shadow-lg">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider mb-1">
            <span className="cursor-pointer hover:underline" onClick={() => onNavigate?.('mfg-dashboard')}>Manufacturing</span>
            <span>/</span>
            <span className="text-white">Production Plan</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight">Production Plan</h1>
          <p className="text-xs text-slate-400 mt-1">
            Master scheduling for manufactured products, quantities, completion targets & material requirements.
          </p>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition shadow-md shadow-amber-500/20"
        >
          <Plus className="w-4 h-4" />
          <span>+ New Production Plan</span>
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
          <button onClick={fetchInitialData} className="underline text-xs font-bold">Retry</button>
        </div>
      )}

      {/* Top Search and Filters Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search Plan No, Product..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white text-xs pl-9 pr-3 py-2 rounded-lg focus:border-amber-500 outline-none"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white text-xs px-3 py-2 rounded-lg outline-none font-medium"
          >
            <option value="ALL">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Planned">Planned</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Production Plan Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <RefreshCw className="w-6 h-6 text-amber-500 animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-500 font-semibold">Loading Production Plans...</p>
          </div>
        ) : filteredPlans.length === 0 ? (
          <div className="p-12 text-center">
            <Layers className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No production plans found</p>
            <p className="text-xs text-slate-500 mt-1">Create a new plan to schedule manufactured products.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-slate-950/80 text-slate-700 dark:text-slate-300 font-bold uppercase border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="p-3.5">Plan No</th>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5">Product</th>
                  <th className="p-3.5 text-right">Qty</th>
                  <th className="p-3.5">Required Date</th>
                  <th className="p-3.5 text-center">Priority</th>
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60 font-medium">
                {filteredPlans.map(plan => (
                  <tr key={plan.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                    <td className="p-3.5 font-bold font-mono text-amber-600 dark:text-amber-400">
                      {plan.planNo}
                    </td>
                    <td className="p-3.5 text-slate-600 dark:text-slate-400 font-medium">
                      {plan.planDate || plan.createdAt?.split('T')[0]}
                    </td>
                    <td className="p-3.5 font-bold text-slate-900 dark:text-white">
                      {plan.productName}
                      <span className="block text-[10px] text-slate-500 font-mono font-normal">[{plan.productCode}]</span>
                    </td>
                    <td className="p-3.5 text-right font-black text-slate-900 dark:text-white">
                      {plan.plannedQuantity.toLocaleString()} <span className="text-[10px] text-slate-500 font-normal">{plan.unit}</span>
                    </td>
                    <td className="p-3.5 font-semibold text-slate-800 dark:text-slate-200">
                      {plan.requiredDate}
                    </td>
                    <td className="p-3.5 text-center">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getPriorityBadgeClass(plan.priority)}`}>
                        {plan.priority}
                      </span>
                    </td>
                    <td className="p-3.5 text-center">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeClass(plan.status)}`}>
                        {plan.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Action buttons based on status */}
                        {(plan.status === 'Draft' || plan.status === 'Planned') && (
                          <button
                            onClick={() => handleUpdateStatus(plan, 'In Progress')}
                            className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 border border-amber-500/20 font-bold text-[10px] rounded-lg transition flex items-center gap-1"
                            title="Start Production"
                          >
                            <Play className="w-3 h-3 fill-amber-500" />
                            <span>Start</span>
                          </button>
                        )}

                        {plan.status === 'In Progress' && (
                          <button
                            onClick={() => handleUpdateStatus(plan, 'Completed')}
                            className="px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 border border-emerald-500/20 font-bold text-[10px] rounded-lg transition flex items-center gap-1"
                            title="Mark Complete"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Complete</span>
                          </button>
                        )}

                        <button
                          onClick={() => setViewingPlan(plan)}
                          className="p-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg transition"
                          title="View Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleOpenEditModal(plan)}
                          className="p-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg transition"
                          title="Edit Plan"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeletePlan(plan.id, plan.planNo)}
                          className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-lg transition"
                          title="Delete Plan"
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

      {/* View Details Modal */}
      {viewingPlan && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div>
                <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-widest block">
                  Production Plan Details
                </span>
                <h2 className="text-base font-black flex items-center gap-2">
                  <span>{viewingPlan.planNo}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full border ${getStatusBadgeClass(viewingPlan.status)}`}>
                    {viewingPlan.status}
                  </span>
                </h2>
              </div>
              <button
                onClick={() => setViewingPlan(null)}
                className="text-slate-400 hover:text-white font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-slate-500 text-[10px] font-bold uppercase block">Product Name</span>
                  <span className="font-bold text-slate-900 dark:text-white text-sm block">{viewingPlan.productName}</span>
                  <span className="text-slate-500 font-mono text-[10px]">[{viewingPlan.productCode}]</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] font-bold uppercase block">Planned Quantity</span>
                  <span className="font-black text-amber-600 dark:text-amber-400 text-base block">
                    {viewingPlan.plannedQuantity.toLocaleString()} {viewingPlan.unit}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <span className="text-slate-500 text-[10px] font-bold uppercase block">Plan Date</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{viewingPlan.planDate || viewingPlan.createdAt?.split('T')[0]}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] font-bold uppercase block">Required Date</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{viewingPlan.requiredDate}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] font-bold uppercase block">Priority</span>
                  <span className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded-full border mt-0.5 ${getPriorityBadgeClass(viewingPlan.priority)}`}>
                    {viewingPlan.priority}
                  </span>
                </div>
              </div>

              {viewingPlan.remarks && (
                <div>
                  <span className="text-slate-500 text-[10px] font-bold uppercase block mb-1">Remarks</span>
                  <p className="p-2.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 italic">
                    "{viewingPlan.remarks}"
                  </p>
                </div>
              )}

              {/* Materials Required Section */}
              <div>
                <span className="text-slate-900 dark:text-white font-bold block mb-2">
                  Materials Required
                </span>
                {!viewingPlan.materialsRequired || viewingPlan.materialsRequired.length === 0 ? (
                  <p className="text-slate-500 italic p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                    No material breakdown specified for this plan.
                  </p>
                ) : (
                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-300 font-bold uppercase text-[10px]">
                        <tr>
                          <th className="p-2.5">Material</th>
                          <th className="p-2.5 text-right">Required Qty</th>
                          <th className="p-2.5">Unit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {viewingPlan.materialsRequired.map((mat, idx) => (
                          <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                            <td className="p-2.5 font-bold text-slate-900 dark:text-white">
                              {mat.materialName} <span className="text-[10px] text-slate-500 font-mono font-normal">[{mat.materialCode}]</span>
                            </td>
                            <td className="p-2.5 text-right font-bold text-amber-600 dark:text-amber-400">
                              {mat.requiredQuantity}
                            </td>
                            <td className="p-2.5 font-semibold text-slate-700 dark:text-slate-300">
                              {mat.unit}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setViewingPlan(null)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Production Plan Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 max-h-[90vh] flex flex-col">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
              <h2 className="text-base font-black flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-400" />
                <span>{editingPlan ? 'Edit Production Plan' : 'New Production Plan'}</span>
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs overflow-y-auto grow">
              {formError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Plan No <span className="text-slate-400 font-normal">(Auto)</span>
                  </label>
                  <input
                    type="text"
                    value={editingPlan ? editingPlan.planNo : '[Auto-Generated]'}
                    disabled
                    className="w-full bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-500 p-2.5 rounded-xl font-mono font-bold cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Plan Date
                  </label>
                  <input
                    type="date"
                    value={formData.planDate}
                    onChange={e => setFormData({ ...formData, planDate: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white p-2.5 rounded-xl font-medium focus:border-amber-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Product <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.productId}
                  onChange={e => handleProductSelect(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white p-2.5 rounded-xl font-medium focus:border-amber-500 outline-none"
                  required
                >
                  <option value="">Select Manufactured Product from Product Master...</option>
                  {products.filter(p => (p.status || (p.isActive ? 'Active' : 'Inactive')) === 'Active').map(p => (
                    <option key={p.id} value={p.id}>
                      [{p.productCode}] {p.name || p.productName} ({p.unit || p.uom || 'Units'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Planned Quantity <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.plannedQuantity}
                    onChange={e => setFormData({ ...formData, plannedQuantity: parseFloat(e.target.value) || 0 })}
                    placeholder="Enter planned quantity"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white p-2.5 rounded-xl font-bold focus:border-amber-500 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Unit <span className="text-slate-400 font-normal">(Auto)</span>
                  </label>
                  <input
                    type="text"
                    value={formData.unit || 'Units'}
                    readOnly
                    className="w-full bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white p-2.5 rounded-xl font-bold cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Required Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.requiredDate}
                    onChange={e => setFormData({ ...formData, requiredDate: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white p-2.5 rounded-xl font-medium focus:border-amber-500 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Priority
                  </label>
                  <select
                    value={formData.priority}
                    onChange={e => setFormData({ ...formData, priority: e.target.value as ProductionPlanPriority })}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white p-2.5 rounded-xl font-medium focus:border-amber-500 outline-none"
                  >
                    <option value="Low">Low</option>
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Remarks / Notes
                </label>
                <textarea
                  rows={2}
                  value={formData.remarks}
                  onChange={e => setFormData({ ...formData, remarks: e.target.value })}
                  placeholder="Additional production instructions or customer PO references..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white p-2.5 rounded-xl font-medium focus:border-amber-500 outline-none"
                />
              </div>

              {/* Optional Materials Required Section */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 dark:text-white">
                    Materials Required (Optional)
                  </span>
                  <button
                    type="button"
                    onClick={handleAddMaterialItem}
                    className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 font-bold text-[10px] rounded-lg border border-amber-500/20 flex items-center gap-1 transition"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>+ Add Material</span>
                  </button>
                </div>

                {formData.materialsRequired.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {formData.materialsRequired.map((mat, idx) => (
                      <div key={mat.id || idx} className="grid grid-cols-12 gap-2 items-center bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                        <div className="col-span-5">
                          <select
                            value={mat.materialId}
                            onChange={e => handleUpdateMaterialItem(mat.id, 'materialId', e.target.value)}
                            className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white p-2 rounded-lg text-xs"
                          >
                            {materials.map(m => (
                              <option key={m.id} value={m.id}>
                                [{m.materialCode}] {m.materialName}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-span-4">
                          <input
                            type="number"
                            min="0.01"
                            step="any"
                            value={mat.requiredQuantity}
                            onChange={e => handleUpdateMaterialItem(mat.id, 'requiredQuantity', parseFloat(e.target.value) || 0)}
                            placeholder="Qty"
                            className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white p-2 rounded-lg text-xs font-bold"
                          />
                        </div>
                        <div className="col-span-2 text-slate-600 dark:text-slate-400 font-bold text-[11px] text-center truncate">
                          {mat.unit}
                        </div>
                        <div className="col-span-1 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveMaterialItem(mat.id)}
                            className="p-1 text-rose-400 hover:text-rose-300"
                            title="Remove Material"
                          >
                            <Trash className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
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
                  {submitting ? 'Saving...' : editingPlan ? 'Update Plan' : 'Save Production Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
