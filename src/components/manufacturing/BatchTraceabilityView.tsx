import React, { useState, useEffect } from 'react';
import { 
  Network, Search, CheckCircle2, ShieldCheck, Factory, 
  Cpu, ArrowRight, Layers, FileText, UserCheck, RefreshCw
} from 'lucide-react';
import { BatchTraceabilityRecord } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface BatchTraceabilityViewProps {
  onNavigate: (view: string) => void;
}

export function BatchTraceabilityView({ onNavigate }: BatchTraceabilityViewProps) {
  const { organization } = useAuth();
  const { showToast } = useToast();

  const [searchBatch, setSearchBatch] = useState('BAT-2026-4021');
  const [traceData, setTraceData] = useState<BatchTraceabilityRecord | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    handleSearch();
  }, []);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchBatch.trim()) return;

    try {
      setLoading(true);
      const res = await fetch(`/api/mfg/traceability/${encodeURIComponent(searchBatch)}`, {
        headers: { 'x-organization-id': organization?.id || '' }
      });
      if (res.ok) setTraceData(await res.json());
    } catch (err) {
      console.error('Error searching batch traceability', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Network className="w-5 h-5 text-purple-400" />
            <span>End-to-End Batch & Lot Traceability</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Bi-directional audit genealogy from supplier raw material heat numbers to finished goods dispatch.
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="flex gap-3 bg-slate-900/60 p-4 rounded-2xl border border-slate-800 shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchBatch}
            onChange={e => setSearchBatch(e.target.value)}
            placeholder="Enter Batch No (e.g. BAT-2026-4021)..."
            className="w-full bg-slate-950 text-white font-mono text-xs pl-9 pr-4 py-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow transition"
        >
          Trace Genealogy
        </button>
      </form>

      {loading ? (
        <div className="p-8 text-center text-slate-500">Querying batch genealogy node map...</div>
      ) : traceData ? (
        <div className="space-y-6">
          {/* Header Node */}
          <div className="bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 border border-purple-500/30 rounded-2xl p-6 shadow-xl text-white">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-mono text-purple-400 font-bold uppercase tracking-wider block">
                  Target Batch Node
                </span>
                <h2 className="text-2xl font-black tracking-tight mt-1">{traceData.batchNo}</h2>
                <p className="text-xs text-slate-300 mt-1">{traceData.productName} ({traceData.productCode})</p>
              </div>

              <div className="flex items-center gap-3">
                <div className="bg-slate-900/80 px-4 py-2 rounded-xl border border-slate-800 text-center">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Quantity</span>
                  <span className="text-sm font-bold text-white">{traceData.quantityProduced} {traceData.unit}</span>
                </div>
                <div className="bg-slate-900/80 px-4 py-2 rounded-xl border border-slate-800 text-center">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Release Status</span>
                  <span className="text-sm font-bold text-emerald-400">{traceData.releaseStatus}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Geneological Tree Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Raw Material Origins */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                <Layers className="w-4 h-4" /> Raw Material Batches
              </h3>
              <div className="space-y-2">
                {traceData.rawMaterialBatches.map((rm, idx) => (
                  <div key={idx} className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 text-xs space-y-1">
                    <span className="font-bold text-white block">{rm.materialName}</span>
                    <p className="text-[11px] text-slate-400 font-mono">Heat/Batch: {rm.batchNo}</p>
                    <p className="text-[11px] text-slate-400">Supplier: {rm.supplier} (GRN: {rm.grnNo})</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Shopfloor Execution Context */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-2">
                <Factory className="w-4 h-4" /> Production Execution
              </h3>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">PO Number:</span>
                  <strong className="text-amber-400">{traceData.productionOrderNo}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Work Order:</span>
                  <strong className="text-amber-400">{traceData.workOrderNo}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Work Center:</span>
                  <span className="text-slate-200">{traceData.workCenterName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Machine:</span>
                  <span className="text-slate-200">{traceData.machineName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Operator:</span>
                  <span className="text-white font-bold">{traceData.operatorName}</span>
                </div>
              </div>
            </div>

            {/* Quality Release */}
            <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" /> Quality Assurance
              </h3>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">In-Process QC:</span>
                  <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 font-bold rounded">
                    {traceData.inProcessQcResult}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Final QC Check:</span>
                  <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 font-bold rounded">
                    {traceData.finalQcResult}
                  </span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-800">
                  <span className="text-slate-400">Finished Lot:</span>
                  <strong className="text-amber-400 font-mono">{traceData.finishedGoodsBatchNo}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Timeline Audit Trail */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
              Chronological Batch Audit Trail
            </h3>
            <div className="space-y-3 pt-2">
              {traceData.historyTimeline.map((item, i) => (
                <div key={i} className="flex gap-4 items-start text-xs border-l-2 border-purple-500 pl-4 py-1">
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">{item.step}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{item.timestamp.replace('T', ' ').slice(0, 16)}</span>
                    </div>
                    <p className="text-slate-400 text-[11px]">{item.details}</p>
                    <span className="text-[10px] text-purple-400 font-semibold block">Executed by: {item.operatorOrUser}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
