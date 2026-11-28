import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Info,
  Lock,
  LogIn,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { ActiveView, RentalRecord, formatINR } from '../types';
import { ToolVisual } from './ToolVisual';

interface EscrowViewProps {
  rentals: RentalRecord[];
  loadingRentals: boolean;
  user: User | null;
  onSignIn: () => Promise<void>;
  onConfirmReturn: (rental: RentalRecord) => Promise<void>;
  onNavigate: (view: ActiveView) => void;
}

export const EscrowView: React.FC<EscrowViewProps> = ({
  rentals,
  loadingRentals,
  user,
  onSignIn,
  onConfirmReturn,
  onNavigate,
}) => {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeRentals = useMemo(
    () => rentals.filter((r) => r.status === 'active_escrow'),
    [rentals]
  );

  const completedRentals = useMemo(
    () => rentals.filter((r) => r.status === 'completed'),
    [rentals]
  );

  const metrics = useMemo(() => {
    const heldInEscrow = activeRentals.reduce((sum, r) => sum + r.ownerPayoutAmount, 0);
    const releasedToOwners = completedRentals.reduce((sum, r) => sum + r.ownerPayoutAmount, 0);
    const totalCommission = rentals.reduce((sum, r) => sum + r.commissionAmount, 0);
    return {
      heldInEscrow,
      releasedToOwners,
      totalCommission,
      activeCount: activeRentals.length,
    };
  }, [rentals, activeRentals, completedRentals]);

  const handleRelease = async (rental: RentalRecord) => {
    setError(null);
    setConfirmingId(rental.id);
    try {
      await onConfirmReturn(rental);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to confirm return.');
    } finally {
      setConfirmingId(null);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-16 space-y-8">
      {/* Header & View Toggle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-orange-700 mb-1">
            UseBuddy 90/10 Escrow Ledger · Simulated Payments
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-slate-900">
            Active Rentals &amp; Escrow
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            View owner contact details, pickup/service addresses, and confirm item return or session completion to release the 90% escrow payout.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => onNavigate('marketplace')}
            className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-md text-slate-700 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Marketplace
          </button>
          <button
            type="button"
            onClick={() => onNavigate('escrow')}
            className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-md bg-white text-slate-900 shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
          >
            Active Rentals &amp; Escrow ({activeRentals.length})
          </button>
        </div>
      </div>

      {/* Simulated Payment Banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-amber-950 leading-relaxed">
          <strong className="font-semibold">Simulated / Demo Escrow System:</strong> All payments shown here are simulated for demonstration. When booked, renters pay 100% to UseBuddy, UseBuddy retains its 10% commission, and holds 90% in escrow until return/completion is confirmed.
        </p>
      </div>

      {!user ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-display font-bold text-slate-900">
            Sign in with Google to view your Escrow Receipts
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Rental records, owner contact details, and escrow release states are protected per account in Firebase Firestore.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign in with Google</span>
          </button>
        </div>
      ) : (
        <>
          {/* Escrow Summary KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Active Escrow Bookings</p>
              <p className="text-2xl font-display font-bold text-slate-900 tabular-nums mt-1">
                {metrics.activeCount}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Owner Payouts Held (90%)</p>
              <p className="text-2xl font-display font-bold text-orange-600 tabular-nums mt-1">
                {formatINR(metrics.heldInEscrow)}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Released to Owners (90%)</p>
              <p className="text-2xl font-display font-bold text-emerald-700 tabular-nums mt-1">
                {formatINR(metrics.releasedToOwners)}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">UseBuddy Commission (10%)</p>
              <p className="text-2xl font-display font-bold text-slate-900 tabular-nums mt-1">
                {formatINR(metrics.totalCommission)}
              </p>
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {/* Active Escrow Section */}
          <section className="space-y-4">
            <h2 className="text-lg font-display font-bold text-slate-900">
              Active Rentals &amp; Bookings in Escrow ({activeRentals.length})
            </h2>

            {loadingRentals ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-500">
                Loading escrow records...
              </div>
            ) : activeRentals.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-display font-bold text-slate-900">
                    No active rentals in escrow
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Book any item or tutor from the marketplace to inspect the receipt with contact info, address, and 90/10 escrow payout release.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('marketplace')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors shrink-0 cursor-pointer"
                >
                  <span>Browse Marketplace</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {activeRentals.map((rental) => (
                  <article
                    key={rental.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="w-24 h-20 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                        <ToolVisual
                          imageKey={rental.itemImageKey}
                          title={rental.itemTitle}
                          category={rental.itemCategory}
                        />
                      </div>
                      <div className="min-w-0 space-y-1.5">
                        <p className="text-xs text-slate-500">
                          {rental.itemCategory} · {rental.days}{' '}
                          {rental.rateUnit === 'session'
                            ? rental.days === 1
                              ? 'session'
                              : 'sessions'
                            : rental.days === 1
                            ? 'day'
                            : 'days'}{' '}
                          ({rental.startDate} to {rental.endDate})
                        </p>
                        <h3 className="text-base font-display font-bold text-slate-900 truncate">
                          {rental.itemTitle}
                        </h3>
                        <p className="text-xs text-slate-600">
                          Owner: <span className="font-medium text-slate-800">{rental.ownerName}</span> · Renter:{' '}
                          <span className="font-medium text-slate-800">{rental.renterName}</span>
                        </p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-700 pt-0.5">
                          <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                            <Phone className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                            <span>{rental.ownerPhone}</span>
                          </span>
                          <span className="inline-flex items-start gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0 mt-0.5" />
                            <span>{rental.fullAddress}</span>
                          </span>
                        </div>
                        <p className="text-xs font-medium text-amber-800 inline-flex items-center gap-1.5 pt-0.5">
                          <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>Simulated Payment · 90% held by UseBuddy until return confirmed</span>
                        </p>
                        {rental.paymentMethod === 'EASY_EMI' && rental.emiBank && rental.emiTenureMonths && rental.emiMonthlyAmount ? (
                          <p className="text-xs font-medium text-indigo-800 inline-flex items-center gap-1.5 tabular-nums">
                            <CreditCard className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                            <span>
                              Simulated Easy EMI: {rental.emiBank} · {rental.emiTenureMonths}m{' '}
                              {rental.emiTotalInterest === 0 ? 'No Cost' : '14% p.a.'} (
                              {formatINR(rental.emiMonthlyAmount)}/mo · Total{' '}
                              {formatINR(rental.emiTotalPayable ?? rental.totalAmount)})
                            </span>
                          </p>
                        ) : (
                          <p className="text-xs text-slate-500 inline-flex items-center gap-1.5">
                            <CreditCard className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>Paid Full Amount Upfront (UPI / Card / NetBanking · Simulated)</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-5 shrink-0 border-t lg:border-t-0 pt-4 lg:pt-0 border-slate-100">
                      <div className="grid grid-cols-3 gap-4 text-xs tabular-nums">
                        <div>
                          <p className="text-slate-500">Total Paid</p>
                          <p className="font-mono font-bold text-slate-900 text-sm mt-0.5">
                            {formatINR(rental.totalAmount)}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500">UseBuddy (10%)</p>
                          <p className="font-mono font-semibold text-orange-700 text-sm mt-0.5">
                            {formatINR(rental.commissionAmount)}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500">Owner Escrow (90%)</p>
                          <p className="font-mono font-bold text-emerald-700 text-sm mt-0.5">
                            {formatINR(rental.ownerPayoutAmount)}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={confirmingId === rental.id}
                        onClick={() => handleRelease(rental)}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold text-xs sm:text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {confirmingId === rental.id
                            ? 'Releasing...'
                            : `Confirm Return & Release ${formatINR(rental.ownerPayoutAmount)}`}
                        </span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Completed & Released Section */}
          {completedRentals.length > 0 && (
            <section className="space-y-4 pt-4">
              <h2 className="text-lg font-display font-bold text-slate-900">
                Completed Bookings &amp; Released Payouts ({completedRentals.length})
              </h2>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <th className="py-3 px-4">Item / Service</th>
                        <th className="py-3 px-4">Owner Contact &amp; Address</th>
                        <th className="py-3 px-4">Period</th>
                        <th className="py-3 px-4 text-right">Paid (100%)</th>
                        <th className="py-3 px-4 text-right">UseBuddy (10%)</th>
                        <th className="py-3 px-4 text-right">Released (90%)</th>
                        <th className="py-3 px-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {completedRentals.map((rental) => (
                        <tr key={rental.id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-4 font-medium text-slate-900">
                            <div>{rental.itemTitle}</div>
                            <div className="text-xs text-slate-500">
                              {rental.itemCategory}
                              {rental.paymentMethod === 'EASY_EMI' && rental.emiBank && rental.emiTenureMonths
                                ? ` · ${rental.emiBank} ${rental.emiTenureMonths}m EMI`
                                : ''}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs">
                            <div className="font-medium text-slate-800">{rental.ownerName} · {rental.ownerPhone}</div>
                            <div className="truncate">{rental.fullAddress}</div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums">
                            {rental.days} {rental.rateUnit === 'session' ? 'sess.' : 'd'} · {rental.startDate}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                            {formatINR(rental.totalAmount)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-orange-700">
                            {formatINR(rental.commissionAmount)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-bold tabular-nums text-emerald-700">
                            {formatINR(rental.ownerPayoutAmount)}
                          </td>
                          <td className="py-3.5 px-4 text-xs font-semibold text-emerald-700">
                            <span className="inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              90% Released (Simulated)
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
};
