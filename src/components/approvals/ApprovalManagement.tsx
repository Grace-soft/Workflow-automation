import React, { useState, useEffect } from 'react';
import { CheckCircle2, XCircle, Clock, AlertCircle, Check, X, MessageSquare } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ApprovalRequest } from '../../types';

export function ApprovalManagement() {
  const { organization } = useAuth();
  const { showToast } = useToast();

  const [approvals, setApprovals] = useState<ApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true);

  // Action modal
  const [selectedApproval, setSelectedApproval] = useState<ApprovalRequest | null>(null);
  const [actionType, setActionType] = useState<'Approved' | 'Rejected' | 'Changes Requested'>('Approved');
  const [comment, setComment] = useState('');

  const fetchApprovals = async () => {
    try {
      const res = await fetch('/api/approvals', {
        headers: { 'x-organization-id': organization?.id || '' }
      });
      if (res.ok) {
        setApprovals(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApprovals();
  }, [organization?.id]);

  const handleExecuteApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApproval) return;

    try {
      const res = await fetch(`/api/approvals/${selectedApproval.id}/action`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-organization-id': organization?.id || ''
        },
        body: JSON.stringify({ action: actionType, comments: comment })
      });

      if (res.ok) {
        showToast('success', 'Approval Action Processed', `Request ${actionType}`);
        setSelectedApproval(null);
        setComment('');
        fetchApprovals();
      }
    } catch (e) {
      showToast('error', 'Action failed');
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <CheckCircle2 className="w-6 h-6 text-emerald-500" />
            Approval Management & Audit Queue
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review multi-stage sign-off requests, governance compliance, and manager decision trails
          </p>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400">Loading approval requests...</div>
      ) : (
        <div className="space-y-4">
          {approvals.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
              No pending approval requests.
            </div>
          ) : (
            approvals.map((appr) => (
              <div
                key={appr.id}
                className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950 px-2 py-0.5 rounded">
                        {appr.taskId}
                      </span>
                      <span className={`px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full border ${
                        appr.status === 'Pending' ? 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse' :
                        appr.status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                        'bg-rose-50 text-rose-700 border-rose-200'
                      }`}>
                        {appr.status}
                      </span>
                    </div>
                    <h3 className="font-bold text-base text-slate-900 dark:text-white">{appr.taskTitle}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Requested by <strong className="text-slate-700 dark:text-slate-300">{appr.requestedByUserName}</strong> on {new Date(appr.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  {appr.status === 'Pending' && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedApproval(appr);
                          setActionType('Approved');
                        }}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-sm"
                      >
                        <Check className="w-4 h-4" />
                        <span>Approve</span>
                      </button>

                      <button
                        onClick={() => {
                          setSelectedApproval(appr);
                          setActionType('Rejected');
                        }}
                        className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-sm"
                      >
                        <X className="w-4 h-4" />
                        <span>Reject</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Multi-step Approval Chain Preview */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Approval Chain Workflow</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    {appr.approvalChain.map((step) => (
                      <div
                        key={step.step}
                        className={`px-3 py-1.5 rounded-xl border text-xs flex items-center gap-2 ${
                          step.status === 'Approved' ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300' :
                          step.status === 'Pending' ? 'bg-amber-50/60 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 font-bold' :
                          'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
                        }`}
                      >
                        <span className="font-bold text-[10px]">Step {step.step}:</span>
                        <span>{step.approverName}</span>
                        <span className="font-bold">({step.status})</span>
                      </div>
                    ))}
                  </div>
                </div>

                {appr.comments && (
                  <p className="text-xs text-slate-500 bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl">
                    <strong>Comments:</strong> {appr.comments}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Decision Modal */}
      {selectedApproval && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
              {actionType} Request #{selectedApproval.taskId}
            </h3>
            <p className="text-xs text-slate-500 mb-4">{selectedApproval.taskTitle}</p>

            <form onSubmit={handleExecuteApproval} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Manager Decision Comments
                </label>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Reason for decision, audit sign-off details..."
                  rows={3}
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedApproval(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-6 py-2 text-white font-bold text-xs rounded-xl ${
                    actionType === 'Approved' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-rose-600 hover:bg-rose-500'
                  }`}
                >
                  Confirm {actionType}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
