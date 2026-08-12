import React, { useState, useEffect } from 'react';
import { 
  Factory, Plus, Play, CheckCircle2, Clock, AlertCircle, 
  Layers, Search, Filter, ArrowRight, UserCheck, Cpu, Calendar
} from 'lucide-react';
import { ProductionOrder, Product, WorkCenter, Machine, User } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface ProductionOrdersViewProps {
  onNavigate: (view: string) => void;
}

export function ProductionOrdersView({ onNavigate }: ProductionOrdersViewProps) {
  const { organization } = useAuth();
  const { showToast } = useToast();

  const [orders, setOrders] = useState<ProductionOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [workCenters, setWorkCenters] = useState<WorkCenter[]>([]);
  const [machines, setMachines] = useState<Machine[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  // Modal State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [formData, setFormData] = useState({
    productId: '',
    plannedQuantity: 100,
    startDate: new Date().toISOString().split('T')[0],
    expectedCompletionDate: new Date(Date.now() + 7*86400000).toISOString().split('T')[0],
    workCenterId: '',
    machineId: '',
    operatorId: '',
    priority: 'Medium' as any,
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const headers = { 'x-organization-id': organization?.id || '' };

      const [poRes, prdRes, wcRes, mchRes, usrRes] = await Promise.all([
        fetch('/api/mfg/production-orders', { headers }),
        fetch('/api/mfg/products', { headers }),
        fetch('/api/mfg/work-centers', { headers }),
        fetch('/api/mfg/machines', { headers }),
        fetch('/api/users', { headers }),
      ]);

      if (poRes.ok) setOrders(await poRes.json());
      if (prdRes.ok) {
        const prds = await prdRes.json();
        setProducts(prds);
        if (prds.length > 0) setFormData(prev => ({ ...prev, productId: prds[0].id }));
      }
      if (wcRes.ok) setWorkCenters(await wcRes.json());
      if (mchRes.ok) setMachines(await mchRes.json());
      if (usrRes.ok) setUsers(await usrRes.json());
    } catch (err) {
      console.error('Error loading production orders data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const selectedProd = products.find(p => p.id === formData.productId);
    const selectedOperator = users.find(u => u.id === formData.operatorId);
    const selectedMachine = machines.find(m => m.id === formData.machineId);

    try {
      const res = await fetch('/api/mfg/production-orders', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || '' 
        },
        body: JSON.stringify({
          productId: formData.productId,
          productCode: selectedProd?.productCode || 'PRD-01',
          productName: selectedProd?.name || 'Production Item',
          plannedQuantity: formData.plannedQuantity,
          targetQuantity: formData.plannedQuantity,
          startDate: formData.startDate,
          expectedCompletionDate: formData.expectedCompletionDate,
          workCenterId: formData.workCenterId || workCenters[0]?.id,
          machineId: formData.machineId,
          machineName: selectedMachine?.name,
          operatorId: formData.operatorId,
          operatorName: selectedOperator?.fullName || 'Alex Rivera',
          priority: formData.priority,
        })
      });

      if (res.ok) {
        showToast('Production Order created successfully!', 'success');
        setIsCreateOpen(false);
        fetchData();
      }
    } catch (err) {
      showToast('Failed to create production order', 'error');
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: string, autoCreateWO = false) => {
    try {
      const res = await fetch(`/api/mfg/production-orders/${id}/status`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || '' 
        },
        body: JSON.stringify({ status: newStatus, autoCreateWorkOrder: autoCreateWO })
      });

      if (res.ok) {
        showToast(`Production Order status updated to ${newStatus}`, 'success');
        fetchData();
      }
    } catch (err) {
      showToast('Failed updating order status', 'error');
    }
  };

  const filteredOrders = orders.filter(o => {
    const matchesSearch = o.id.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          o.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          o.productCode.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (st: string) => {
    switch (st) {
      case 'Planned': return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
      case 'Released': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'In Production': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'QC Pending': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'Completed': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      default: return 'bg-slate-500/10 text-slate-400';
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-500 uppercase tracking-wider mb-1">
            <span className="cursor-pointer hover:underline" onClick={() => onNavigate?.('mfg-dashboard')}>Manufacturing</span>
            <span>/</span>
            <span className="text-slate-900 dark:text-white">Production Orders</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Factory className="w-5 h-5 text-amber-500" />
            <span>Production Orders</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Schedule, release, and track end-to-end manufacturing orders across work centers.
          </p>
        </div>
        <button
          onClick={() => setIsCreateOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-amber-500/20 transition"
        >
          <Plus className="w-4 h-4" />
          <span>Create Production Order</span>
        </button>
      </div>

      {/* Filters & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search Order No, Product..."
            className="w-full bg-slate-950 text-slate-200 text-xs pl-9 pr-4 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
          {['All', 'Planned', 'Released', 'In Production', 'QC Pending', 'Completed'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                statusFilter === st
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Production Orders Table */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 font-bold uppercase tracking-wider text-[10px] border-b border-slate-800">
              <tr>
                <th className="p-3.5">Order No</th>
                <th className="p-3.5">Product & Code</th>
                <th className="p-3.5">Planned / Target</th>
                <th className="p-3.5">Completed</th>
                <th className="p-3.5">Start Date</th>
                <th className="p-3.5">Priority</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-500">
                    No production orders found.
                  </td>
                </tr>
              ) : (
                filteredOrders.map(order => {
                  const progressPct = Math.min(100, Math.round((order.completedQuantity / order.plannedQuantity) * 100));

                  return (
                    <tr key={order.id} className="hover:bg-slate-800/40 transition">
                      <td className="p-3.5 font-bold text-amber-400">{order.id}</td>
                      <td className="p-3.5">
                        <span className="font-semibold text-white block">{order.productName}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{order.productCode}</span>
                      </td>
                      <td className="p-3.5 font-semibold text-slate-200">
                        {order.plannedQuantity} Units
                      </td>
                      <td className="p-3.5">
                        <div className="w-32 space-y-1">
                          <div className="flex justify-between text-[10px] font-bold">
                            <span>{order.completedQuantity}</span>
                            <span>{progressPct}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                            <div className="bg-amber-400 h-full rounded-full transition-all" style={{ width: `${progressPct}%` }} />
                          </div>
                        </div>
                      </td>
                      <td className="p-3.5 text-slate-400">{order.startDate.split('T')[0]}</td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          order.priority === 'Critical' ? 'bg-rose-500/20 text-rose-400' :
                          order.priority === 'High' ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-300'
                        }`}>
                          {order.priority}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${getStatusColor(order.status)}`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right space-x-2">
                        {order.status === 'Planned' && (
                          <button
                            onClick={() => handleUpdateStatus(order.id, 'Released', true)}
                            className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded text-[10px] font-bold shadow"
                          >
                            Release & Create WO
                          </button>
                        )}
                        {order.status === 'Released' && (
                          <button
                            onClick={() => handleUpdateStatus(order.id, 'In Production')}
                            className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded text-[10px] font-bold shadow"
                          >
                            Start Production
                          </button>
                        )}
                        {order.status === 'In Production' && (
                          <button
                            onClick={() => handleUpdateStatus(order.id, 'QC Pending')}
                            className="px-2.5 py-1 bg-purple-600 hover:bg-purple-500 text-white rounded text-[10px] font-bold shadow"
                          >
                            Send to QC
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Order Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-xl rounded-2xl p-6 space-y-4 shadow-2xl">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Factory className="w-5 h-5 text-amber-500" />
              <span>Create New Production Order</span>
            </h2>

            <form onSubmit={handleCreateOrder} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Product</label>
                <select
                  value={formData.productId}
                  onChange={e => {
                    const selId = e.target.value;
                    const selPrd = products.find(p => p.id === selId);
                    setFormData({ 
                      ...formData, 
                      productId: selId,
                      workCenterId: selPrd?.defaultWorkCenterId || formData.workCenterId
                    });
                  }}
                  className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500 font-medium"
                  required
                >
                  <option value="">Select Product from Master...</option>
                  {products.filter(p => (p.status || (p.isActive ? 'Active' : 'Inactive')) === 'Active').map(p => (
                    <option key={p.id} value={p.id}>
                      [{p.productCode}] {p.name} {p.batchTracking ? '• [Batch Tracked]' : ''} {p.qcRequired ? '• [QC Req]' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Planned Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.plannedQuantity}
                    onChange={e => setFormData({ ...formData, plannedQuantity: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Priority</label>
                  <select
                    value={formData.priority}
                    onChange={e => setFormData({ ...formData, priority: e.target.value as any })}
                    className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={e => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Expected Completion</label>
                  <input
                    type="date"
                    value={formData.expectedCompletionDate}
                    onChange={e => setFormData({ ...formData, expectedCompletionDate: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Work Center</label>
                  <select
                    value={formData.workCenterId}
                    onChange={e => setFormData({ ...formData, workCenterId: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                  >
                    <option value="">Select Work Center</option>
                    {workCenters.map(w => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Machine</label>
                  <select
                    value={formData.machineId}
                    onChange={e => setFormData({ ...formData, machineId: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                  >
                    <option value="">Select Machine</option>
                    {machines.map(m => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Operator</label>
                  <select
                    value={formData.operatorId}
                    onChange={e => setFormData({ ...formData, operatorId: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                  >
                    <option value="">Select Operator</option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>{u.fullName}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg"
                >
                  Create Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
