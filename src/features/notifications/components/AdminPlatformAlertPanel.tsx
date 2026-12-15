'use client';

import React, { useState } from 'react';
import { AlertTriangle, Bell, Mail, Send } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '@/components/ui/Button';
import { notificationApi } from '../services/notificationApi';
import type { NotificationRecipientRole } from '../types/notification.types';

const TARGET_ROLE_OPTIONS: Array<{
  value: NotificationRecipientRole;
  label: string;
}> = [
  { value: 'admin', label: 'Admins' },
  { value: 'shopkeeper', label: 'Shopkeepers' },
  { value: 'customer', label: 'Customers' },
  { value: 'wholesaler', label: 'Wholesalers' },
];

export const AdminPlatformAlertPanel: React.FC = () => {
  const [severity, setSeverity] = useState<'info' | 'warning' | 'critical'>('warning');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetRoles, setTargetRoles] = useState<NotificationRecipientRole[]>(['admin']);
  const [sendInApp, setSendInApp] = useState(true);
  const [sendEmail, setSendEmail] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const toggleTargetRole = (role: NotificationRecipientRole) => {
    setTargetRoles((prev) =>
      prev.includes(role) ? prev.filter((item) => item !== role) : [...prev, role],
    );
  };

  const handleDispatchAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      toast.error('Title and message are required.');
      return;
    }
    if (targetRoles.length === 0) {
      toast.error('Please select at least one target role.');
      return;
    }
    if (!sendInApp && !sendEmail) {
      toast.error('Select at least one delivery channel (In-App Notification or Email).');
      return;
    }

    setSubmitting(true);
    try {
      await notificationApi.publishPlatformAlert({
        severity,
        title: title.trim(),
        message: message.trim(),
        targetRoles,
        sendInApp,
        sendEmail,
      });

      const channelsUsed = [
        sendInApp ? 'In-App Notification' : null,
        sendEmail ? 'Email' : null,
      ]
        .filter(Boolean)
        .join(' + ');

      toast.success(`Platform alert sent (${channelsUsed}) to: ${targetRoles.join(', ')}.`);
      setTitle('');
      setMessage('');
    } catch {
      toast.error('Failed to publish platform alert.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleDispatchAlert}
      className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-xs"
    >
      <div className="flex items-center gap-2">
        <AlertTriangle size={16} className="text-amber-600" />
        <h3 className="text-sm font-bold text-slate-900">Broadcast Platform Alert</h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Severity</label>
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value as 'info' | 'warning' | 'critical')}
            className="w-full h-9 px-3 text-xs rounded-lg border border-slate-300 bg-white outline-none focus:border-indigo-600"
          >
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="critical">Critical</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1">Alert Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Razorpay Webhook Latency Spike"
            className="w-full h-9 px-3 text-xs rounded-lg border border-slate-300 outline-none focus:border-indigo-600"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">Alert Message</label>
        <textarea
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe the operational issue, maintenance window, or notice for the selected roles..."
          className="w-full p-3 text-xs rounded-lg border border-slate-300 outline-none focus:border-indigo-600"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
        <div>
          <p className="text-xs font-medium text-slate-700 mb-2">Target Roles</p>
          <div className="flex flex-wrap gap-2">
            {TARGET_ROLE_OPTIONS.map((option) => {
              const checked = targetRoles.includes(option.value);
              return (
                <label
                  key={option.value}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer select-none transition-colors ${
                    checked
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleTargetRole(option.value)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>{option.label}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-700 mb-2">Delivery Channels</p>
          <div className="flex flex-wrap gap-2">
            <label
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer select-none transition-colors ${
                sendInApp
                  ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <input
                type="checkbox"
                checked={sendInApp}
                onChange={(e) => setSendInApp(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <Bell size={13} />
              <span>In-App Notification</span>
            </label>

            <label
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer select-none transition-colors ${
                sendEmail
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <input
                type="checkbox"
                checked={sendEmail}
                onChange={(e) => setSendEmail(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <Mail size={13} />
              <span>Email</span>
            </label>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <p className="text-[11px] text-slate-500">
          Selected roles receive notifications based on the checked channels (and each user&apos;s category preferences).
        </p>
        <Button type="submit" size="sm" loading={submitting} icon={<Send size={13} />}>
          Send Platform Alert
        </Button>
      </div>
    </form>
  );
};

export default AdminPlatformAlertPanel;
