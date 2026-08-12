import React, { useState, useEffect } from 'react';
import { 
  Award, ShieldAlert, CheckCircle2, XCircle, Plus, Search, 
  Filter, ClipboardCheck, AlertTriangle, Layers, FileText, ArrowRight, RefreshCw
} from 'lucide-react';
import { QCParameter, QCPlan, QCInspection, WorkOrder } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface QualityControlModuleProps {
  initialWorkOrderId?: string;
  onNavigate: (view: string, data?: any) => void;
}

export function QualityControlModule({ initialWorkOrderId, onNavigate }: QualityControlModuleProps) {
  const { user, organization } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'fast-entry' | 'incoming' | 'in-process' | 'final' | 'parameters' | 'plans' | 'history'>('fast-entry');

  const [inspections, setInspections] = useState<QCInspection[]>([]);
  const [parameters, setParameters] = useState<QCParameter[]>([]);
  const [plans, setPlans] = useState<QCPlan[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  
  const [loading, setLoading] = useState(true);

  // Fast Inspection Form State
  const [selectedWOId, setSelectedWOId] = useState(initialWorkOrderId || '');
  const [selectedInspectionType, setSelectedInspectionType] = useState<'Incoming' | 'In-Process' | 'Final'>('In-Process');
  const [selectedPlanId, setSelectedPlanId] = useState('qcp-1');
  const [paramInputs, setParamInputs] = useState<Record<string, number | string>>({
    'par-1': 10.01,
    'par-2': 55.0,
    'par-3': 1.2
  });
  const [inspectionRemarks, setInspectionRemarks] = useState('');

  // New Parameter / Plan Modal States
  const [isNewParamOpen, setIsNewParamOpen] = useState(false);
  const [newParamForm, setNewParamForm] = useState({
    parameterName: '',
    description: '',
    measurementType: 'Numeric',
    unit: 'mm',
    minValue: 9.8,
    maxValue: 10.2,
    targetValue: 10.0,
    specification: 'ISO Standard',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const headers = { 'x-organization-id': organization?.id || '' };

      const [qciRes, parRes, qcpRes, woRes] = await Promise.all([
        fetch('/api/mfg/qc-inspections', { headers }),
        fetch('/api/mfg/qc-parameters', { headers }),
        fetch('/api/mfg/qc-plans', { headers }),
        fetch('/api/mfg/work-orders', { headers }),
      ]);

      if (qciRes.ok) setInspections(await qciRes.json());
      if (parRes.ok) setParameters(await parRes.json());
      if (qcpRes.ok) setPlans(await qcpRes.json());
      if (woRes.ok) {
        const wos = await woRes.json();
        setWorkOrders(wos);
        if (!selectedWOId && wos.length > 0) setSelectedWOId(wos[0].id);
      }
    } catch (err) {
      console.error('Error fetching QC data', err);
    } finally {
      setLoading(false);
    }
  };

  const selectedWO = workOrders.find(w => w.id === selectedWOId);
  const selectedPlan = plans.find(p => p.id === selectedPlanId) || plans[0];

  // Auto-evaluate parameter pass/fail
  const evaluatedParams = selectedPlan?.parameters.map(p => {
    const val = Number(paramInputs[p.parameterId] ?? p.targetValue ?? 0);
    const pass = (p.minValue === undefined || val >= p.minValue) && 
                 (p.maxValue === undefined || val <= p.maxValue);
    return {
      ...p,
      measuredValue: val,
      isPass: pass,
    };
  }) || [];

  const overallPass = evaluatedParams.every(p => p.isPass);

  const handleSubmitInspection = async (forcedResult?: 'Pass' | 'Fail') => {
    const result = forcedResult || (overallPass ? 'Pass' : 'Fail');

    try {
      const res = await fetch('/api/mfg/qc-inspections', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || ''
        },
        body: JSON.stringify({
          inspectionType: selectedInspectionType,
          workOrderId: selectedWO?.id,
          productionOrderId: selectedWO?.productionOrderId,
          productId: selectedWO?.productId || 'prd-101',
          productName: selectedWO?.productName || 'Precision Item',
          batchNo: selectedWO?.batchNo || 'BAT-2026-X',
          sampleQuantity: selectedPlan?.sampleQuantity || 10,
          qcPlanId: selectedPlan?.id,
          qcPlanNo: selectedPlan?.planNo,
          parameterValues: evaluatedParams.map(p => ({
            parameterId: p.parameterId,
            parameterName: p.parameterName,
            measuredValue: p.measuredValue,
            isPass: p.isPass,
          })),
          result,
          remarks: inspectionRemarks,
          inspectorId: user?.id || 'usr-mgr-1',
          inspectorName: user?.fullName || 'Sarah Jenkins',
        })
      });

      if (res.ok) {
        if (result === 'Fail') {
          showToast('🚨 QC FAILED: Automated NCR, Rework Order & WO Pause triggered!', 'error');
        } else {
          showToast('✅ QC Inspection PASSED & Recorded!', 'success');
        }
        setInspectionRemarks('');
        fetchData();
        setActiveTab('history');
      }
    } catch (err) {
      showToast('Failed to record inspection', 'error');
    }
  };

  const handleCreateParam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/mfg/qc-parameters', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || ''
        },
        body: JSON.stringify(newParamForm)
      });
      if (res.ok) {
        showToast('QC Parameter created successfully!', 'success');
        setIsNewParamOpen(false);
        fetchData();
      }
    } catch (err) {
      showToast('Failed to create QC parameter', 'error');
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-500 uppercase tracking-wider mb-1">
            <span>Quality Control</span>
            <span>/</span>
            <span className="text-slate-900 dark:text-white">QC Inspection</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-500" />
            <span>Quality Control (QC) & Inspection Management</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Incoming, in-process, and final inspection plans with automated NCR/Rework execution triggers.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('mfg-ncr')}
            className="flex items-center gap-2 px-3 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-bold text-xs rounded-xl border border-rose-500/30 transition"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>NCR / Rejections</span>
          </button>
          <button
            onClick={() => onNavigate('mfg-rework')}
            className="flex items-center gap-2 px-3 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 font-bold text-xs rounded-xl border border-amber-500/30 transition"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Rework Orders</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 overflow-x-auto pb-2">
        {[
          { id: 'fast-entry', label: '⚡ Fast Inspection Entry' },
          { id: 'incoming', label: 'Incoming QC' },
          { id: 'in-process', label: 'In-Process QC' },
          { id: 'final', label: 'Final QC' },
          { id: 'parameters', label: 'QC Parameters' },
          { id: 'plans', label: 'QC Plans' },
          { id: 'history', label: 'Inspection History' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-white bg-slate-900/60 border border-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: FAST INSPECTION ENTRY */}
      {activeTab === 'fast-entry' && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-emerald-400" />
                <span>Shopfloor Inspector Entry Station</span>
              </h2>
              <p className="text-xs text-slate-400">Record parameter measurements against active work orders</p>
            </div>
            <span className="px-3 py-1 bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-bold rounded-full">
              Automated NCR Trigger Active
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Select Work Order / Batch</label>
              <select
                value={selectedWOId}
                onChange={e => setSelectedWOId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
              >
                {workOrders.map(w => (
                  <option key={w.id} value={w.id}>
                    {w.id} - {w.productName} (Batch: {w.batchNo})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Inspection Stage</label>
              <select
                value={selectedInspectionType}
                onChange={e => setSelectedInspectionType(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
              >
                <option value="Incoming">Incoming (Raw Material)</option>
                <option value="In-Process">In-Process (Machining/Assembly)</option>
                <option value="Final">Final Inspection (Certificate of Conformance)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">QC Plan</label>
              <select
                value={selectedPlanId}
                onChange={e => setSelectedPlanId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
              >
                {plans.map(p => (
                  <option key={p.id} value={p.id}>{p.planNo} - {p.productName}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Dynamic QC Parameters Checklist */}
          <div className="space-y-3 pt-2">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              QC Parameters & Specified Tolerances
            </h3>

            <div className="space-y-3">
              {evaluatedParams.map(p => (
                <div 
                  key={p.parameterId}
                  className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-4 transition ${
                    p.isPass ? 'bg-slate-950/60 border-slate-800' : 'bg-rose-950/20 border-rose-500/40'
                  }`}
                >
                  <div>
                    <span className="text-xs font-bold text-white block">{p.parameterName}</span>
                    <span className="text-[10px] text-slate-400">
                      Specification: <strong>{p.specification}</strong> | Min: {p.minValue ?? 'N/A'} {p.unit} - Max: {p.maxValue ?? 'N/A'} {p.unit}
                    </span>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400">Measured:</span>
                      <input
                        type="number"
                        step="0.01"
                        value={paramInputs[p.parameterId] ?? p.targetValue ?? 0}
                        onChange={e => setParamInputs({ ...paramInputs, [p.parameterId]: Number(e.target.value) })}
                        className="w-28 bg-slate-900 border border-slate-700 text-white font-bold text-xs p-2 rounded-lg text-right focus:border-amber-500"
                      />
                      <span className="text-xs font-semibold text-slate-400">{p.unit}</span>
                    </div>

                    <span className={`px-2.5 py-1 rounded text-xs font-bold flex items-center gap-1 ${
                      p.isPass ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                    }`}>
                      {p.isPass ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                      {p.isPass ? 'PASS' : 'FAIL'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1">Inspector Remarks / Defect Description</label>
            <textarea
              rows={2}
              value={inspectionRemarks}
              onChange={e => setInspectionRemarks(e.target.value)}
              placeholder="Add observation notes or defect details if failing..."
              className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-3 rounded-xl focus:border-amber-500"
            />
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-800">
            <div className="flex items-center gap-2 text-xs">
              <span>Evaluated Result:</span>
              <span className={`font-black text-sm ${overallPass ? 'text-emerald-400' : 'text-rose-400'}`}>
                {overallPass ? 'PASS (ALL PARAMETERS IN SPEC)' : 'FAIL (OUT OF TOLERANCE)'}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => handleSubmitInspection('Fail')}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow-lg transition"
              >
                Force Reject & Raise NCR
              </button>
              <button
                onClick={() => handleSubmitInspection('Pass')}
                className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-emerald-500/20 transition"
              >
                Submit Pass Inspection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2, 3, 4: STAGE QC LISTS */}
      {(activeTab === 'incoming' || activeTab === 'in-process' || activeTab === 'final') && (
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden shadow-sm p-4 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-bold text-white capitalize">{activeTab} QC Inspections Log</h2>
            <button
              onClick={() => setActiveTab('fast-entry')}
              className="px-3 py-1.5 bg-amber-500 text-slate-950 font-bold text-xs rounded-lg"
            >
              Run New Inspection
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 font-bold uppercase text-[10px]">
                <tr>
                  <th className="p-3">Inspection No</th>
                  <th className="p-3">Product / Batch</th>
                  <th className="p-3">Inspector</th>
                  <th className="p-3">Sample Qty</th>
                  <th className="p-3">Result</th>
                  <th className="p-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {inspections.filter(i => i.inspectionType.toLowerCase() === activeTab || (activeTab === 'in-process' && i.inspectionType === 'In-Process')).map(insp => (
                  <tr key={insp.id} className="hover:bg-slate-800/40">
                    <td className="p-3 font-bold text-amber-400">{insp.inspectionNo}</td>
                    <td className="p-3">
                      <span className="font-semibold text-white block">{insp.productName}</span>
                      <span className="text-[10px] text-slate-400 font-mono">Batch: {insp.batchNo}</span>
                    </td>
                    <td className="p-3 text-slate-300">{insp.inspectorName}</td>
                    <td className="p-3">{insp.sampleQuantity} Units</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        insp.result === 'Pass' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                      }`}>
                        {insp.result}
                      </span>
                    </td>
                    <td className="p-3 text-slate-400">{insp.inspectionDate.split('T')[0]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: QC PARAMETERS MASTER */}
      {activeTab === 'parameters' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-bold text-white">QC Parameters Library</h2>
            <button
              onClick={() => setIsNewParamOpen(true)}
              className="px-3 py-1.5 bg-amber-500 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1"
            >
              <Plus className="w-4 h-4" /> Add Parameter
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {parameters.map(param => (
              <div key={param.id} className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-amber-400">{param.parameterId}</span>
                  <span className="px-2 py-0.5 bg-slate-800 text-slate-300 text-[10px] font-bold rounded">
                    {param.measurementType}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white">{param.parameterName}</h3>
                <p className="text-xs text-slate-400">{param.specification}</p>
                <div className="pt-2 border-t border-slate-800/80 flex justify-between text-xs font-mono text-slate-300">
                  <span>Target: {param.targetValue ?? 'N/A'} {param.unit}</span>
                  <span>Tolerance: [{param.minValue ?? '-'} to {param.maxValue ?? '+'}] {param.unit}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: QC PLANS MASTER */}
      {activeTab === 'plans' && (
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-white">Quality Inspection Plans (QCP)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {plans.map(plan => (
              <div key={plan.id} className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-amber-400">{plan.planNo}</span>
                  <span className="text-[10px] font-bold text-slate-400">{plan.revision}</span>
                </div>
                <h3 className="text-sm font-bold text-white">{plan.productName}</h3>
                <div className="text-xs text-slate-400 space-y-1">
                  <p>Sampling: <strong>{plan.samplingMethod}</strong> ({plan.sampleQuantity} samples)</p>
                  <p>Criteria: <strong>{plan.acceptanceCriteria}</strong></p>
                </div>
                <div className="pt-2 border-t border-slate-800">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1">Inspected Parameters ({plan.parameters.length})</span>
                  <div className="flex flex-wrap gap-1">
                    {plan.parameters.map((p, i) => (
                      <span key={i} className="px-2 py-0.5 bg-slate-950 text-slate-300 border border-slate-800 text-[10px] rounded">
                        {p.parameterName}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: INSPECTION HISTORY */}
      {activeTab === 'history' && (
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden shadow-sm p-4 space-y-4">
          <h2 className="text-sm font-bold text-white">Audit Log & Full QC Inspection History</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 font-bold uppercase text-[10px]">
                <tr>
                  <th className="p-3">Inspection No</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Product / Batch</th>
                  <th className="p-3">Inspector</th>
                  <th className="p-3">Result</th>
                  <th className="p-3">Remarks</th>
                  <th className="p-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {inspections.map(i => (
                  <tr key={i.id} className="hover:bg-slate-800/40">
                    <td className="p-3 font-bold text-amber-400">{i.inspectionNo}</td>
                    <td className="p-3 text-slate-300">{i.inspectionType}</td>
                    <td className="p-3">
                      <span className="font-semibold text-white block">{i.productName}</span>
                      <span className="text-[10px] text-slate-400 font-mono">Batch: {i.batchNo}</span>
                    </td>
                    <td className="p-3 text-slate-300">{i.inspectorName}</td>
                    <td className="p-3">
                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${
                        i.result === 'Pass' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                      }`}>
                        {i.result}
                      </span>
                    </td>
                    <td className="p-3 text-slate-400">{i.remarks || 'No issues observed.'}</td>
                    <td className="p-3 text-slate-400">{i.inspectionDate.split('T')[0]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* New QC Parameter Modal */}
      {isNewParamOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-2xl p-6 space-y-4 shadow-2xl">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" />
              <span>Add QC Parameter</span>
            </h2>

            <form onSubmit={handleCreateParam} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Parameter Name</label>
                <input
                  type="text"
                  required
                  value={newParamForm.parameterName}
                  onChange={e => setNewParamForm({ ...newParamForm, parameterName: e.target.value })}
                  placeholder="e.g. Surface Roughness Ra"
                  className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Unit</label>
                  <input
                    type="text"
                    value={newParamForm.unit}
                    onChange={e => setNewParamForm({ ...newParamForm, unit: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Target Value</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newParamForm.targetValue}
                    onChange={e => setNewParamForm({ ...newParamForm, targetValue: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Min Value (Lower Spec Limit)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newParamForm.minValue}
                    onChange={e => setNewParamForm({ ...newParamForm, minValue: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Max Value (Upper Spec Limit)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newParamForm.maxValue}
                    onChange={e => setNewParamForm({ ...newParamForm, maxValue: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Specification Standard</label>
                <input
                  type="text"
                  value={newParamForm.specification}
                  onChange={e => setNewParamForm({ ...newParamForm, specification: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 text-white text-xs p-2.5 rounded-xl focus:border-amber-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsNewParamOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg"
                >
                  Save Parameter
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
