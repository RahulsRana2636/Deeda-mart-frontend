'use client';

import React, { useEffect } from 'react';
import { Bell, Mail, Zap } from 'lucide-react';
import { useNotificationStore } from '../store/useNotificationStore';
import type {
  NotificationCategory,
  NotificationRecipientRole,
} from '../types/notification.types';

interface NotificationPreferencesPanelProps {
  roleScope?: NotificationRecipientRole;
}

export const NotificationPreferencesPanel: React.FC<NotificationPreferencesPanelProps> = ({
  roleScope,
}) => {
  const {
    preferences,
    preferencesLoading,
    savingCategory,
    fetchPreferences,
    updatePreference,
  } = useNotificationStore();

  useEffect(() => {
    void fetchPreferences(roleScope);
  }, [roleScope, fetchPreferences]);

  const handleToggle = (
    category: NotificationCategory,
    field: 'inAppEnabled' | 'realtimeToastEnabled' | 'emailEnabled',
    currentValue: boolean,
  ) => {
    void updatePreference({
      category,
      [field]: !currentValue,
    });
  };

  if (preferencesLoading && preferences.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 text-xs text-slate-500">
        Loading notification preferences...
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
      <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70">
        <h2 className="text-sm font-bold text-slate-900">Channel Preferences by Category</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Control how you receive notifications across In-App History, Real-Time Popups, and Email.
        </p>
      </div>

      <div className="divide-y divide-slate-100">
        {preferences.map((pref) => {
          const isSaving = savingCategory === pref.category;
          return (
            <div
              key={pref.category}
              className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-slate-900">{pref.label}</p>
                <p className="text-xs text-slate-500">{pref.description}</p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100">
                  <input
                    type="checkbox"
                    checked={pref.inAppEnabled}
                    disabled={isSaving}
                    onChange={() =>
                      handleToggle(pref.category, 'inAppEnabled', pref.inAppEnabled)
                    }
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <Bell size={13} className="text-indigo-600" />
                  <span>In-App</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100">
                  <input
                    type="checkbox"
                    checked={pref.realtimeToastEnabled}
                    disabled={isSaving || !pref.inAppEnabled}
                    onChange={() =>
                      handleToggle(
                        pref.category,
                        'realtimeToastEnabled',
                        pref.realtimeToastEnabled,
                      )
                    }
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <Zap size={13} className="text-amber-500" />
                  <span>Real-time Popup</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100">
                  <input
                    type="checkbox"
                    checked={pref.emailEnabled}
                    disabled={isSaving}
                    onChange={() =>
                      handleToggle(pref.category, 'emailEnabled', pref.emailEnabled)
                    }
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <Mail size={13} className="text-emerald-600" />
                  <span>Email</span>
                </label>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default NotificationPreferencesPanel;
