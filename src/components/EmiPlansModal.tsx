import React, { useMemo, useState } from 'react';
import { CheckCircle2, CreditCard, Info, Landmark, ShieldCheck, X } from 'lucide-react';
import {
  EMI_BANKS,
  EMI_TENURES,
  EmiBankName,
  EmiTenureMonths,
  MarketplaceListing,
  calculateEmiPlan,
  calculateEscrowBreakdown,
  formatINR,
} from '../types';

interface EmiPlansModalProps {
  open: boolean;
  listing: MarketplaceListing | null;
  rentalAmount: number;
  rentalDays: number;
  isPreviewOnly?: boolean;
  selectedBank?: EmiBankName;
  selectedTenure?: EmiTenureMonths;
  onClose: () => void;
  onSelectPlan?: (bank: EmiBankName, tenure: EmiTenureMonths) => void;
  onBookWithEmi?: (bank: EmiBankName, tenure: EmiTenureMonths) => void;
}

export const EmiPlansModal: React.FC<EmiPlansModalProps> = ({
  open,
  listing,
  rentalAmount,
  rentalDays,
  isPreviewOnly = false,
  selectedBank,
  selectedTenure,
  onClose,
  onSelectPlan,
  onBookWithEmi,
}) => {
  const [bankFilter, setBankFilter] = useState<EmiBankName | 'All'>('All');

  const tenurePlans = useMemo(() => {
    return EMI_TENURES.map((months) => calculateEmiPlan(rentalAmount, months));
  }, [rentalAmount]);

  const escrow = useMemo(
    () => calculateEscrowBreakdown(rentalAmount, 1),
    [rentalAmount]
  );

  const visibleBanks = useMemo(() => {
    if (bankFilter === 'All') return EMI_BANKS;
    return EMI_BANKS.filter((b) => b.name === bankFilter);
  }, [bankFilter]);

  if (!open || !listing) return null;

  const isTutor = listing.category === 'Teachers & Tutors';

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="emi-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl my-auto">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <CreditCard className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h2 id="emi-modal-title" className="text-lg font-display font-bold truncate">
                Bank EMI Plans &amp; Monthly Installment Comparison
              </h2>
              <p className="text-xs text-slate-300 truncate">
                {listing.title} · {rentalDays}{' '}
                {isTutor
                  ? rentalDays === 1
                    ? 'session'
                    : 'sessions'
                  : rentalDays === 1
                  ? 'day'
                  : 'days'}{' '}
                ({formatINR(rentalAmount)})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close EMI plans modal"
            className="text-slate-400 hover:text-white p-1.5 rounded-lg cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Simulated EMI & Escrow Notice */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-3">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-950 leading-relaxed space-y-1">
              <p>
                <strong className="font-semibold">Simulated / Demo EMI Plans:</strong> No real bank card, credit limit, or NACH mandate is charged. <strong>3 &amp; 6 Months</strong> feature <strong>No Cost EMI (0% interest)</strong>, while <strong>9 &amp; 12 Months</strong> use <strong>14% p.a. reducing interest</strong>.
              </p>
              {isPreviewOnly && (
                <p className="font-semibold text-orange-800">
                  Preview shown for {rentalDays} {isTutor ? 'sessions' : 'days'} ({formatINR(rentalAmount)}). Select 7+ {isTutor ? 'sessions' : 'days'} or ₹3,000+ total at checkout to pay via Easy EMI.
                </p>
              )}
            </div>
          </div>

          {/* Summary Bar: Rental Value + Escrow 90/10 Transparency */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs tabular-nums">
            <div>
              <p className="text-slate-500">Rental Value (100%)</p>
              <p className="text-base font-display font-bold text-slate-900 mt-0.5">
                {formatINR(rentalAmount)}
              </p>
            </div>
            <div>
              <p className="text-slate-500">UseBuddy Commission (10%)</p>
              <p className="text-base font-mono font-semibold text-orange-700 mt-0.5">
                {formatINR(escrow.commissionAmount)}
              </p>
            </div>
            <div>
              <p className="text-slate-500 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Owner Escrow Payout (90%)</span>
              </p>
              <p className="text-base font-mono font-bold text-emerald-700 mt-0.5">
                {formatINR(escrow.ownerPayoutAmount)}
              </p>
            </div>
          </div>

          {/* Bank Filter Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBankFilter('All')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                bankFilter === 'All'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              All 5 Banks
            </button>
            {EMI_BANKS.map((bank) => (
              <button
                key={bank.name}
                type="button"
                onClick={() => setBankFilter(bank.name)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  bankFilter === bank.name
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {bank.name}
              </button>
            ))}
          </div>

          {/* Bank EMI Comparison Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Bank / EMI Partner</th>
                    <th className="py-3 px-4">Tenure</th>
                    <th className="py-3 px-4">Interest Rate</th>
                    <th className="py-3 px-4 text-right">Monthly EMI</th>
                    <th className="py-3 px-4 text-right">Total Interest</th>
                    <th className="py-3 px-4 text-right">Total Payable</th>
                    {(onSelectPlan || onBookWithEmi) && (
                      <th className="py-3 px-4 text-right">Action</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {visibleBanks.map((bank) =>
                    tenurePlans.map((plan, idx) => {
                      const isSelected =
                        selectedBank === bank.name && selectedTenure === plan.months;

                      return (
                        <tr
                          key={`${bank.name}-${plan.months}`}
                          className={
                            isSelected
                              ? 'bg-amber-50/70'
                              : idx % 2 === 0
                              ? 'bg-white hover:bg-slate-50/70'
                              : 'bg-slate-50/30 hover:bg-slate-50/70'
                          }
                        >
                          <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                            <span className="inline-flex items-center gap-2">
                              <Landmark className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                              <span>{bank.name}</span>
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-800 font-medium tabular-nums whitespace-nowrap">
                            {plan.months} Months
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            {plan.isNoCost ? (
                              <span className="font-semibold text-emerald-700">
                                No Cost EMI (0% p.a.)
                              </span>
                            ) : (
                              <span className="text-slate-600 tabular-nums">
                                14% p.a. (Reducing)
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                            {formatINR(plan.monthlyInstallment)}/mo
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                            {plan.totalInterest === 0
                              ? '₹0 (No Cost)'
                              : formatINR(plan.totalInterest)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                            {formatINR(plan.totalPayable)}
                          </td>
                          {(onSelectPlan || onBookWithEmi) && (
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              {onSelectPlan ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onSelectPlan(bank.name, plan.months);
                                    onClose();
                                  }}
                                  className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                    isSelected
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                  }`}
                                >
                                  {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                                  <span>{isSelected ? 'Selected' : 'Select Plan'}</span>
                                </button>
                              ) : onBookWithEmi ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onBookWithEmi(bank.name, plan.months);
                                  }}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  <span>Choose Plan</span>
                                </button>
                              ) : null}
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs text-slate-500">
            <p>
              All EMI plans are simulated/demo illustrations. Full rental value ({formatINR(rentalAmount)}) enters UseBuddy escrow upfront, with 90% ({formatINR(escrow.ownerPayoutAmount)}) released to the owner upon confirmed return.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-lg transition-colors self-end sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
