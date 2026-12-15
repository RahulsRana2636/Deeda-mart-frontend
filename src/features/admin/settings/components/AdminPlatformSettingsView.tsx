'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Save, History, RefreshCw, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Skeleton from '@/components/ui/Skeleton';
import { getApiErrorMessage } from '@/lib/api-client';
import { adminMarketplaceApi } from '@/features/admin/services/adminMarketplaceApi';
import type {
  PlatformSettings,
  PlatformSettingsAuditLog,
} from '@/features/admin/types/adminMarketplace.types';
import { formatOrderDate } from '@/features/orders/utils/order.utils';

export const AdminPlatformSettingsView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'general' | 'moderation' | 'checkout' | 'flags' | 'audit'>('general');
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [auditLogs, setAuditLogs] = useState<PlatformSettingsAuditLog[]>([]);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [s, logs] = await Promise.all([
        adminMarketplaceApi.getPlatformSettings(),
        adminMarketplaceApi.getPlatformSettingsAuditLogs(),
      ]);
      setSettings(s);
      setAuditLogs(logs);
    } catch {
      toast.error('Failed to load platform settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const updated = await adminMarketplaceApi.updatePlatformSettings({
        ...settings,
        reason: reason.trim() || undefined,
      });
      setSettings(updated);
      setReason('');
      toast.success('Platform settings saved and audited.');
      const logs = await adminMarketplaceApi.getPlatformSettingsAuditLogs();
      setAuditLogs(logs);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Failed to save platform settings.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Platform Settings"
          description="Global marketplace governance, checkout rules, moderation policies, and feature flags."
          breadcrumbs={[{ label: 'Console', href: '/admin' }, { label: 'Platform Settings' }]}
        />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Settings & Governance"
        description="Configure marketplace branding, verification policies, shipping/COD thresholds, maintenance mode, and feature toggles."
        breadcrumbs={[
          { label: 'Console', href: '/admin' },
          { label: 'Platform Settings' },
        ]}
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={() => void loadAll()}
            icon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
          >
            Refresh
          </Button>
        }
      />

      <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200 w-fit">
        {[
          { id: 'general', label: 'General & Support' },
          { id: 'moderation', label: 'Verification & Moderation' },
          { id: 'checkout', label: 'Orders, COD & Shipping' },
          { id: 'flags', label: 'Maintenance & Feature Flags' },
          { id: 'audit', label: `Audit Trail (${auditLogs.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as 'general' | 'moderation' | 'checkout' | 'flags' | 'audit')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              activeTab === tab.id ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'audit' ? (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 shadow-xs">
          <div className="flex items-center gap-2">
            <History size={16} className="text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">Configuration Audit Log</h3>
          </div>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-slate-500">No configuration changes logged yet.</p>
          ) : (
            <div className="space-y-2">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-slate-900">
                      {log.reason || 'Platform configuration updated'}
                    </span>
                    <span className="text-[11px] text-slate-400">{formatOrderDate(log.createdAt)}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Actor: {log.changedBy ? log.changedBy.slice(0, 8) : 'System'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 shadow-xs text-xs">
          {activeTab === 'general' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Platform Name</label>
                <input
                  type="text"
                  value={settings.platformName}
                  onChange={(e) => setSettings({ ...settings, platformName: e.target.value })}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tagline</label>
                <input
                  type="text"
                  value={settings.tagline}
                  onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Support Email</label>
                <input
                  type="email"
                  value={settings.supportEmail}
                  onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Support Phone</label>
                <input
                  type="text"
                  value={settings.supportPhone}
                  onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Base Currency</label>
                <input
                  type="text"
                  maxLength={3}
                  value={settings.currency}
                  onChange={(e) => setSettings({ ...settings, currency: e.target.value.toUpperCase() })}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Timezone</label>
                <input
                  type="text"
                  value={settings.timezone}
                  onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                  className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          )}

          {activeTab === 'moderation' && (
            <div className="space-y-3">
              {(
                [
                  {
                    key: 'requireShopVerification',
                    label: 'Require Admin KYC Verification for New Shops',
                    desc: 'New storefronts stay in pending queue until verified by an administrator.',
                  },
                  {
                    key: 'requireProductApproval',
                    label: 'Require Admin Approval for New Product Listings',
                    desc: 'New seller products stay in moderation queue before appearing on marketplace.',
                  },
                  {
                    key: 'autoApproveVerifiedShopProducts',
                    label: 'Auto-Approve Products from Verified Shops',
                    desc: 'Skip manual product review when the storefront is already KYC verified.',
                  },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(settings[item.key])}
                    onChange={(e) => setSettings({ ...settings, [item.key]: e.target.checked })}
                    className="mt-0.5 rounded border-slate-300 text-indigo-600"
                  />
                  <div>
                    <p className="font-semibold text-slate-900">{item.label}</p>
                    <p className="text-slate-500 mt-0.5">{item.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          )}

          {activeTab === 'checkout' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Minimum Order Amount (INR)</label>
                  <input
                    type="number"
                    min="0"
                    value={settings.minOrderAmount}
                    onChange={(e) => setSettings({ ...settings, minOrderAmount: Number(e.target.value) })}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Default Shipping Fee (INR)</label>
                  <input
                    type="number"
                    min="0"
                    value={settings.defaultShippingFee}
                    onChange={(e) => setSettings({ ...settings, defaultShippingFee: Number(e.target.value) })}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Free Shipping Threshold (INR)</label>
                  <input
                    type="number"
                    min="0"
                    value={settings.freeShippingThreshold}
                    onChange={(e) => setSettings({ ...settings, freeShippingThreshold: Number(e.target.value) })}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Default Return Window (Days)</label>
                  <input
                    type="number"
                    min="0"
                    value={settings.defaultReturnWindowDays}
                    onChange={(e) => setSettings({ ...settings, defaultReturnWindowDays: Number(e.target.value) })}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unpaid Order Auto-Cancel (Minutes)</label>
                  <input
                    type="number"
                    min="5"
                    value={settings.orderAutoCancelMinutes}
                    onChange={(e) => setSettings({ ...settings, orderAutoCancelMinutes: Number(e.target.value) })}
                    className="w-full h-9 px-3 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-2">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.codEnabled}
                    onChange={(e) => setSettings({ ...settings, codEnabled: e.target.checked })}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span className="font-semibold text-slate-700">Enable Cash on Delivery (COD)</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.gstEnabled}
                    onChange={(e) => setSettings({ ...settings, gstEnabled: e.target.checked })}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span className="font-semibold text-slate-700">Enable GST Tax Engine</span>
                </label>
              </div>
            </div>
          )}

          {activeTab === 'flags' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg border border-amber-200 bg-amber-50 space-y-3">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.maintenanceMode}
                    onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
                    className="rounded border-amber-400 text-amber-600"
                  />
                  <span className="font-bold text-amber-900 flex items-center gap-1.5">
                    <ShieldAlert size={14} /> Enable Maintenance Mode
                  </span>
                </label>
                <input
                  type="text"
                  value={settings.maintenanceMessage}
                  onChange={(e) => setSettings({ ...settings, maintenanceMessage: e.target.value })}
                  className="w-full h-9 px-3 border border-amber-300 rounded-lg bg-white"
                  placeholder="Public maintenance banner message..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    { key: 'allowNewRegistrations', label: 'Allow New Customer Registrations' },
                    { key: 'allowSellerOnboarding', label: 'Allow New Seller / Shop Onboarding' },
                    { key: 'couponsEnabled', label: 'Enable Coupons & Promo Codes' },
                    { key: 'loyaltyEnabled', label: 'Enable Loyalty Points & Referrals' },
                  ] as const
                ).map((f) => (
                  <label key={f.key} className="flex items-center gap-2.5 p-3 rounded-lg border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings[f.key])}
                      onChange={(e) => setSettings({ ...settings, [f.key]: e.target.checked })}
                      className="rounded border-slate-300 text-indigo-600"
                    />
                    <span className="font-medium text-slate-800">{f.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="border-t border-slate-200 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Optional change reason for audit log..."
              className="h-9 px-3 border border-slate-300 rounded-lg w-full sm:w-80"
            />
            <div className="flex items-center gap-3">
              <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                <CheckCircle2 size={12} className="text-emerald-600" /> Last updated {formatOrderDate(settings.updatedAt)}
              </span>
              <Button type="submit" variant="primary" size="sm" loading={saving} icon={<Save size={14} />}>
                Save Settings
              </Button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};

export default AdminPlatformSettingsView;
