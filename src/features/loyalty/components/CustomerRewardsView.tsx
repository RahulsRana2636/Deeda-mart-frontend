'use client';

import React, { useEffect, useState } from 'react';
import {
  Award,
  Coins,
  Copy,
  Gift,
  Users,
  CheckCircle2,
  Clock,
  Share2,
} from 'lucide-react';
import { toast } from 'react-toastify';
import MarketplaceHeader from '@/components/headers/MarketplaceHeader';
import Footer from '@/components/Footer';
import PageHeader from '@/components/ui/PageHeader';
import StatsCard from '@/components/ui/StatsCard';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Skeleton from '@/components/ui/Skeleton';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useLoyaltyStore } from '../store/useLoyaltyStore';
import { loyaltyApi } from '../services/loyaltyApi';

export const CustomerRewardsView: React.FC = () => {
  const { user, isInitialized, openAuthModal } = useAuthStore();
  const { overview, loading, fetchOverview } = useLoyaltyStore();
  const [referralInput, setReferralInput] = useState('');
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    if (user) {
      void fetchOverview();
    }
  }, [user, fetchOverview]);

  const handleCopyCode = async () => {
    if (!overview?.account.referralCode) return;
    await navigator.clipboard.writeText(overview.account.referralCode);
    toast.success('Referral code copied!');
  };

  const handleCopyInviteLink = async () => {
    if (!overview?.account.referralCode) return;
    const url = `${window.location.origin}/?ref=${overview.account.referralCode}`;
    await navigator.clipboard.writeText(url);
    toast.success('Referral invite link copied!');
  };

  const handleApplyReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!referralInput.trim()) return;
    setApplying(true);
    try {
      await loyaltyApi.applyReferralCode(referralInput.trim());
      toast.success('Referral code applied!');
      setReferralInput('');
      await fetchOverview();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to apply referral code');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <MarketplaceHeader />

      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <PageHeader
          title="Loyalty Points & Referral Rewards"
          description="Earn points on every delivered order, redeem them at checkout, and invite friends for bonus rewards."
        />

        {isInitialized && !user ? (
          <div className="mt-8 bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
            <Award size={40} className="mx-auto text-indigo-600" />
            <h3 className="text-lg font-bold text-slate-900">Sign in to view your Rewards</h3>
            <p className="text-sm text-slate-500">
              Track your loyalty points balance, tier status, and unique referral code.
            </p>
            <Button variant="primary" onClick={openAuthModal}>
              Sign In / Register
            </Button>
          </div>
        ) : loading || !overview ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="space-y-8 mt-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatsCard
                title="Available Points"
                value={`${overview.account.availablePoints.toLocaleString('en-IN')} pts`}
                description={`Worth ₹${(overview.account.availablePoints * overview.settings.pointValueInr).toLocaleString('en-IN')}`}
                icon={Coins}
              />
              <StatsCard
                title="Pending Points"
                value={`${overview.account.pendingPoints.toLocaleString('en-IN')} pts`}
                description="Unlocks on delivery"
                icon={Clock}
              />
              <StatsCard
                title="Loyalty Tier"
                value={overview.account.tier.toUpperCase()}
                description={`${overview.account.lifetimeEarned.toLocaleString('en-IN')} lifetime pts`}
                icon={Award}
              />
              <StatsCard
                title="Referral Earnings"
                value={`${overview.referralSummary.totalBonusPointsEarned.toLocaleString('en-IN')} pts`}
                description={`${overview.referralSummary.rewardedCount} of ${overview.referralSummary.totalInvited} rewarded`}
                icon={Users}
              />
            </div>

            {/* Referral Share & Apply Card */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-gradient-to-br from-indigo-700 to-purple-800 text-white p-6 space-y-4 shadow-sm">
                <div className="flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-wider">
                  <Gift size={15} />
                  <span>Refer & Earn</span>
                </div>
                <h2 className="text-xl font-extrabold">
                  Invite friends & earn +{overview.settings.referrerRewardPoints} pts each!
                </h2>
                <p className="text-xs sm:text-sm text-indigo-100">
                  Your friend gets <strong>+{overview.settings.refereeRewardPoints} bonus points</strong> when their first order of ₹{overview.settings.referralMinOrderAmount}+ is delivered, and you earn <strong>+{overview.settings.referrerRewardPoints} points</strong>!
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <div className="px-4 py-2 rounded-xl bg-white/15 border border-white/25 font-mono font-bold tracking-wider text-sm">
                    {overview.account.referralCode}
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Copy size={14} />}
                    onClick={() => void handleCopyCode()}
                  >
                    Copy Code
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Share2 size={14} />}
                    onClick={() => void handleCopyInviteLink()}
                  >
                    Copy Link
                  </Button>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
                <h3 className="text-base font-extrabold text-slate-900">Have a Friend&apos;s Referral Code?</h3>
                {overview.referredBy ? (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                    <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                    <div className="text-xs space-y-1">
                      <p className="font-bold text-emerald-900">
                        Referral code {overview.referredBy.referralCodeUsed} applied
                      </p>
                      <p className="text-emerald-700">
                        Status: <span className="capitalize font-semibold">{overview.referredBy.status}</span>{' '}
                        {overview.referredBy.status === 'pending'
                          ? `— Complete a qualifying order of ₹${overview.settings.referralMinOrderAmount}+ to unlock +${overview.referredBy.refereeRewardPoints} pts!`
                          : `— +${overview.referredBy.refereeRewardPoints} pts credited!`}
                      </p>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleApplyReferral} className="space-y-3">
                    <p className="text-xs text-slate-500">
                      Apply a referral code before placing your first order to unlock your welcome bonus.
                    </p>
                    <div className="flex gap-2">
                      <input
                        value={referralInput}
                        onChange={(e) => setReferralInput(e.target.value.toUpperCase())}
                        placeholder="Enter REF-XXXXXXXX"
                        className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200 font-mono uppercase"
                      />
                      <Button variant="primary" size="sm" type="submit" loading={applying}>
                        Apply Code
                      </Button>
                    </div>
                  </form>
                )}

                <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
                  <p>• Earn <strong>{overview.settings.pointsPer100Inr} pt</strong> per ₹100 net item spend</p>
                  <p>• Redeem from <strong>{overview.settings.minRedeemPoints} pts</strong> (up to {overview.settings.maxRedemptionPercent}% of order value)</p>
                </div>
              </div>
            </div>

            {/* Points Ledger & Invited Friends */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
                <h3 className="text-base font-extrabold text-slate-900">Points Activity Ledger</h3>
                {overview.ledger.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">No loyalty transactions yet. Place an order to start earning!</p>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                    {overview.ledger.map((entry) => (
                      <div key={entry.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <p className="font-semibold text-slate-800">{entry.description}</p>
                          <p className="text-[11px] text-slate-400">
                            {new Date(entry.createdAt).toLocaleString('en-IN')} •{' '}
                            <span className="capitalize">{entry.status}</span>
                          </p>
                        </div>
                        <span
                          className={`font-extrabold shrink-0 ${
                            entry.pointsDelta >= 0 ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {entry.pointsDelta >= 0 ? `+${entry.pointsDelta}` : entry.pointsDelta} pts
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
                <h3 className="text-base font-extrabold text-slate-900">Invited Friends</h3>
                {overview.referrals.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">No referrals yet. Share your code above to invite friends!</p>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                    {overview.referrals.map((ref) => (
                      <div key={ref.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <p className="font-semibold text-slate-800">
                            {ref.refereeName || ref.refereeEmail || 'Invited Customer'}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Joined {new Date(ref.createdAt).toLocaleDateString('en-IN')}
                          </p>
                        </div>
                        <Badge
                          variant={ref.status === 'rewarded' ? 'success' : 'warning'}
                          size="sm"
                        >
                          {ref.status === 'rewarded'
                            ? `+${ref.referrerRewardPoints} pts`
                            : ref.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};
