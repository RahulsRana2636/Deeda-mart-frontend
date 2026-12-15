'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Coins, Users, Award, Save } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '@/components/ui/PageHeader';
import StatsCard from '@/components/ui/StatsCard';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Skeleton from '@/components/ui/Skeleton';
import { loyaltyApi } from '../services/loyaltyApi';
import type { AdminLoyaltyOverview, LoyaltySettings } from '../types/loyalty.types';

export const AdminLoyaltySettingsView: React.FC = () => {
  const [overview, setOverview] = useState<AdminLoyaltyOverview | null>(null);
  const [settings, setSettings] = useState<LoyaltySettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [adjustUserId, setAdjustUserId] = useState('');
  const [adjustDelta, setAdjustDelta] = useState('100');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjusting, setAdjusting] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const data = await loyaltyApi.getAdminOverview();
      setOverview(data);
      setSettings(data.settings);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load loyalty overview');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const updated = await loyaltyApi.updateAdminSettings(settings);
      setSettings(updated);
      toast.success('Loyalty & referral settings updated');
      await loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleAdjustPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdjusting(true);
    try {
      await loyaltyApi.adjustCustomerPoints({
        userId: adjustUserId.trim(),
        pointsDelta: Number(adjustDelta),
        reason: adjustReason.trim(),
      });
      toast.success('Customer loyalty points adjusted');
      setAdjustUserId('');
      setAdjustReason('');
      await loadOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to adjust points');
    } finally {
      setAdjusting(false);
    }
  };

  if (loading || !overview || !settings) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Loyalty Points & Referral Program"
        description="Configure platform-wide points earn/burn rules, referral reward amounts, and audit ledger entries."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Loyalty Accounts"
          value={overview.stats.totalAccounts}
          icon={Users}
        />
        <StatsCard
          title="Available Points Liability"
          value={`${overview.stats.totalAvailablePoints.toLocaleString('en-IN')} pts`}
          description={`${overview.stats.totalPendingPoints.toLocaleString('en-IN')} pending`}
          icon={Coins}
        />
        <StatsCard
          title="Total Redeemed"
          value={`${overview.stats.totalLifetimeRedeemed.toLocaleString('en-IN')} pts`}
          icon={Award}
        />
        <StatsCard
          title="Rewarded Referrals"
          value={`${overview.stats.rewardedReferrals} / ${overview.stats.totalReferrals}`}
          icon={Users}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleSaveSettings}
          className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs"
        >
          <h3 className="text-base font-extrabold text-slate-900">Program Rules</h3>

          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.isEnabled}
                onChange={(e) => setSettings({ ...settings, isEnabled: e.target.checked })}
              />
              Enable Loyalty Program
            </label>
            <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.referralEnabled}
                onChange={(e) => setSettings({ ...settings, referralEnabled: e.target.checked })}
              />
              Enable Referral Rewards
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Points per ₹100 spent</label>
              <input
                type="number"
                min="0"
                value={settings.pointsPer100Inr}
                onChange={(e) =>
                  setSettings({ ...settings, pointsPer100Inr: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Point Value (INR)</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={settings.pointValueInr}
                onChange={(e) =>
                  setSettings({ ...settings, pointValueInr: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Min Redeem Points</label>
              <input
                type="number"
                min="1"
                value={settings.minRedeemPoints}
                onChange={(e) =>
                  setSettings({ ...settings, minRedeemPoints: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Max Redemption (%)</label>
              <input
                type="number"
                min="1"
                max="100"
                value={settings.maxRedemptionPercent}
                onChange={(e) =>
                  setSettings({ ...settings, maxRedemptionPercent: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Referral Min Order (₹)</label>
              <input
                type="number"
                min="0"
                value={settings.referralMinOrderAmount}
                onChange={(e) =>
                  setSettings({ ...settings, referralMinOrderAmount: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Referrer Bonus (pts)</label>
              <input
                type="number"
                min="0"
                value={settings.referrerRewardPoints}
                onChange={(e) =>
                  setSettings({ ...settings, referrerRewardPoints: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Referee Bonus (pts)</label>
              <input
                type="number"
                min="0"
                value={settings.refereeRewardPoints}
                onChange={(e) =>
                  setSettings({ ...settings, refereeRewardPoints: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
          </div>

          <Button variant="primary" type="submit" loading={saving} icon={<Save size={15} />}>
            Save Program Settings
          </Button>
        </form>

        <div className="space-y-6">
          <form
            onSubmit={handleAdjustPoints}
            className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 text-xs"
          >
            <h3 className="text-base font-extrabold text-slate-900">Manual Points Adjustment</h3>
            <input
              required
              value={adjustUserId}
              onChange={(e) => setAdjustUserId(e.target.value)}
              placeholder="Customer User UUID"
              className="w-full px-3 py-2 rounded-lg border border-slate-200"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                type="number"
                value={adjustDelta}
                onChange={(e) => setAdjustDelta(e.target.value)}
                placeholder="Points (+/-)"
                className="px-3 py-2 rounded-lg border border-slate-200"
              />
              <input
                required
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder="Audit reason"
                className="px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
            <Button variant="secondary" type="submit" loading={adjusting}>
              Apply Adjustment
            </Button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <h3 className="text-base font-extrabold text-slate-900">Recent Ledger Activity</h3>
            <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
              {overview.recentLedger.map((entry) => (
                <div key={entry.id} className="py-2 flex items-center justify-between text-xs gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 truncate">{entry.description}</p>
                    <p className="text-[11px] text-slate-400">{entry.entryType}</p>
                  </div>
                  <Badge variant={entry.pointsDelta >= 0 ? 'success' : 'danger'} size="sm">
                    {entry.pointsDelta >= 0 ? `+${entry.pointsDelta}` : entry.pointsDelta}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
