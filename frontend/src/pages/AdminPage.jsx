import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Shield, Users, Crown, Sparkles, CheckSquare, FileSpreadsheet, Layers } from 'lucide-react';
import AdminUsersTab from '../components/admin/AdminUsersTab';
import AdminWinnerTab from '../components/admin/AdminWinnerTab';
import AdminPdfAiTab from '../components/admin/AdminPdfAiTab';
import AdminReviewQueueTab from '../components/admin/AdminReviewQueueTab';
import AdminBulkImportTab from '../components/admin/AdminBulkImportTab';
import AdminCrudTab from '../components/admin/AdminCrudTab';

const AdminPage = () => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('users');
  const [reviewRefresh, setReviewRefresh] = useState(0);

  const tabs = [
    { id: 'users', label: t('admin.tabs.users'), icon: Users },
    { id: 'winners', label: t('admin.tabs.winners'), icon: Crown },
    { id: 'pdfs', label: t('admin.tabs.pdfs'), icon: Sparkles },
    { id: 'review', label: t('admin.tabs.review'), icon: CheckSquare },
    { id: 'import', label: t('admin.tabs.import'), icon: FileSpreadsheet },
    { id: 'crud', label: t('admin.tabs.crud'), icon: Layers },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="rounded-3xl bg-gradient-to-r from-emerald-deep to-[#022C22] text-white p-6 shadow-islamic border border-gold-royal/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gold-royal text-emerald-deep flex items-center justify-center shrink-0">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold">{t('admin.title')}</h1>
            <p className="text-xs sm:text-sm text-emerald-100">
              Manage youth learners, weekly winners, PDF library, Gemini AI MCQs & bulk imports
            </p>
          </div>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
                active
                  ? 'bg-emerald-deep text-white shadow'
                  : 'bg-white dark:bg-slate-dark border border-ivory-border dark:border-slate-700 hover:border-emerald-deep'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      {activeTab === 'users' && <AdminUsersTab />}
      {activeTab === 'winners' && <AdminWinnerTab />}
      {activeTab === 'pdfs' && (
        <AdminPdfAiTab
          onMcqsGenerated={() => {
            setReviewRefresh((n) => n + 1);
            setActiveTab('review');
          }}
        />
      )}
      {activeTab === 'review' && <AdminReviewQueueTab refreshSignal={reviewRefresh} />}
      {activeTab === 'import' && <AdminBulkImportTab />}
      {activeTab === 'crud' && <AdminCrudTab />}
    </div>
  );
};

export default AdminPage;
