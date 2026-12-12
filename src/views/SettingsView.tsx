import React from 'react';
import { Settings, User, Database, FolderOpen, RefreshCw } from 'lucide-react';
import { useUpGradWorkflow } from '../context/UpGradWorkflowContext';

export const SettingsView: React.FC = () => {
  const { currentUser, storageConfig, refreshData } = useUpGradWorkflow();

  return (
    <div className="p-4 sm:p-6 space-y-4 max-w-[1580px] mx-auto select-none">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-5">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#e21b22]" />
            <span>Portal Settings &amp; Disk Storage Configuration</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Inspect active CRMDATA SQLite disk paths configured via <code className="px-1 py-0.5 rounded bg-slate-100">.env</code>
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
              <Database className="w-4 h-4 text-slate-600" />
              <span>CRMDATA Disk Storage (.env: CRM_DATA_DIR)</span>
            </div>
            {storageConfig ? (
              <div className="text-slate-600 space-y-1 font-mono text-[11px] break-all">
                <div><span className="font-sans font-semibold text-slate-700">CRMDATA Root:</span> {storageConfig.crmDataDir}</div>
                <div><span className="font-sans font-semibold text-slate-700">Student Profiles:</span> {storageConfig.studentProfileDir}</div>
                <div><span className="font-sans font-semibold text-slate-700">Shared Leads DB:</span> {storageConfig.leadDbPath}</div>
                <div><span className="font-sans font-semibold text-slate-700">Website Users DB:</span> {storageConfig.usersDbPath}</div>
              </div>
            ) : (
              <p className="text-slate-500 flex items-center gap-1.5">
                <FolderOpen className="w-4 h-4" />
                <span>Configure CRM_DATA_DIR in .env to set disk storage path.</span>
              </p>
            )}
            <button
              onClick={() => void refreshData()}
              className="mt-2 px-3 py-1.5 rounded-lg bg-[#087cf5] text-white font-bold hover:bg-[#066ee0] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sync Data from CRMDATA Disk</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
