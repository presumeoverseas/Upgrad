import React, { useState } from 'react';
import { Settings, User, CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react';
import { useUpGradWorkflow } from '../context/UpGradWorkflowContext';
import { useDocsPortal } from '../context/DocsPortalContext';

export const SettingsView: React.FC = () => {
  const { currentUser, refreshData } = useUpGradWorkflow();
  const { students, refreshProfiles } = useDocsPortal();
  const [syncing, setSyncing] = useState(false);

  const handleRefreshAll = async () => {
    setSyncing(true);
    try {
      await Promise.all([refreshProfiles(), refreshData()]);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="p-3 sm:p-5 w-full min-w-0 space-y-4 select-none">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-5">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#e21b22]" />
            <span>Portal Settings &amp; Account</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            View your active portal account and refresh synced student pipeline records.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
            <div className="font-bold text-slate-800 flex items-center gap-2">
              <User className="w-4 h-4 text-slate-600" />
              <span>Current Account</span>
            </div>
            <div className="text-slate-600 space-y-1">
              <div>Name: <strong className="text-slate-800">{currentUser?.name}</strong></div>
              <div>Email: <strong className="text-slate-800">{currentUser?.email}</strong></div>
              <div>Role: <span className="font-semibold text-[#e21b22]">{currentUser?.role}</span></div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
            <div className="font-bold text-slate-800 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Portal Connection &amp; Sync</span>
            </div>
            <div className="text-slate-600 space-y-1">
              <div className="flex items-center gap-1.5">
                <span>Status:</span>
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Connected
                </span>
              </div>
              <div>
                Active Student Profiles: <strong className="text-slate-800">{students.length}</strong>
              </div>
            </div>
            <button
              type="button"
              disabled={syncing}
              onClick={() => void handleRefreshAll()}
              className="mt-2 px-3 py-1.5 rounded-lg bg-[#087cf5] text-white font-bold hover:bg-[#066ee0] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'Syncing…' : 'Sync Portal Data'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
