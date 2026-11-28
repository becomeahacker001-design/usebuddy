import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  Calendar,
  CreditCard,
  Info,
  Landmark,
  Lock,
  MapPin,
  Phone,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { db } from '../firebase';
import { SAMPLE_LISTINGS } from '../data/sampleListings';
import {
  EMI_BANKS,
  EMI_TENURES,
  EmiBankName,
  EmiTenureMonths,
  ListingContact,
  MarketplaceListing,
  PaymentMethodType,
  calculateEmiPlan,
  calculateEscrowBreakdown,
  formatINR,
  getCardEmiSummary,
  isEmiEligibleBooking,
} from '../types';
import { ToolVisual } from './ToolVisual';

export interface BookingModalPreset {
  days?: number;
  paymentMethod?: PaymentMethodType;
  bank?: EmiBankName;
  tenure?: EmiTenureMonths;
}

interface BookingModalProps {
  listing: MarketplaceListing | null;
  user: User | null;
  cachedContacts: Record<string, ListingContact>;
  initialPreset?: BookingModalPreset | null;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onOpenEmiPlans: (params: {
    listing: MarketplaceListing;
    amount: number;
    days: number;
    isPreviewOnly: boolean;
    selectedBank: EmiBankName;
    selectedTenure: EmiTenureMonths;
    onSelectPlan: (bank: EmiBankName, tenure: EmiTenureMonths) => void;
  }) => void;
  onConfirmBooking: (params: {
    listing: MarketplaceListing;
    ownerPhone: string;
    fullAddress: string;
    days: number;
    startDate: string;
    endDate: string;
    paymentMethod: PaymentMethodType;
    emiBank?: EmiBankName;
    emiTenureMonths?: EmiTenureMonths;
    emiMonthlyAmount?: number;
    emiTotalInterest?: number;
    emiTotalPayable?: number;
  }) => Promise<void>;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  listing,
  user,
  cachedContacts,
  initialPreset,
  onClose,
  onSignIn,
  onOpenEmiPlans,
  onConfirmBooking,
}) => {
  const [days, setDays] = useState<number>(7);
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    return d.toISOString().split('T')[0];
  });
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('FULL_UPFRONT');
  const [selectedBank, setSelectedBank] = useState<EmiBankName>('HDFC Bank');
  const [selectedTenure, setSelectedTenure] = useState<EmiTenureMonths>(6);
  const [contactInfo, setContactInfo] = useState<{
    ownerPhone: string;
    fullAddress: string;
  } | null>(null);
  const [loadingContact, setLoadingContact] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!listing) return;
    setDays(initialPreset?.days ?? 3);
    setPaymentMethod(initialPreset?.paymentMethod ?? 'FULL_UPFRONT');
    setSelectedBank(initialPreset?.bank ?? 'HDFC Bank');
    setSelectedTenure(initialPreset?.tenure ?? 6);
    setError(null);
  }, [listing, initialPreset]);

  useEffect(() => {
    if (!listing) {
      setContactInfo(null);
      return;
    }

    if (cachedContacts[listing.id]) {
      setContactInfo({
        ownerPhone: cachedContacts[listing.id].ownerPhone,
        fullAddress: cachedContacts[listing.id].fullAddress,
      });
      return;
    }

    const sampleMatch = SAMPLE_LISTINGS.find((s) => s.listing.id === listing.id);
    if (sampleMatch) {
      setContactInfo({
        ownerPhone: sampleMatch.contact.ownerPhone,
        fullAddress: sampleMatch.contact.fullAddress,
      });
      return;
    }

    if (user) {
      setLoadingContact(true);
      getDoc(doc(db, 'listings', listing.id, 'private', 'contact'))
        .then((snap) => {
          if (snap.exists()) {
            const data = snap.data() as ListingContact;
            setContactInfo({
              ownerPhone: data.ownerPhone,
              fullAddress: data.fullAddress,
            });
          } else {
            setContactInfo({
              ownerPhone: '+91 98290 00100',
              fullAddress: `${listing.city} (Confirm exact street landmark with owner)`,
            });
          }
        })
        .catch(() => {
          setContactInfo({
            ownerPhone: '+91 98290 00100',
            fullAddress: `${listing.city} (Pickup details shared on booking)`,
          });
        })
        .finally(() => setLoadingContact(false));
    } else {
      setContactInfo(null);
    }
  }, [listing, user, cachedContacts]);

  const endDate = useMemo(() => {
    const base = new Date(startDate || Date.now());
    base.setDate(base.getDate() + Math.max(1, days));
    return base.toISOString().split('T')[0];
  }, [startDate, days]);

  if (!listing) return null;

  const isTutor = listing.category === 'Teachers & Tutors';
  const breakdown = calculateEscrowBreakdown(listing.dailyRate, days);
  const emiEligible = isEmiEligibleBooking(breakdown.days, breakdown.totalAmount);
  const cardEmiPreview = getCardEmiSummary(listing);
  const activeEmiPlan = calculateEmiPlan(breakdown.totalAmount, selectedTenure);

  const handleOpenEmiComparison = () => {
    const previewDays = emiEligible
      ? breakdown.days
      : cardEmiPreview?.referenceDays ?? 7;
    const previewAmount = emiEligible
      ? breakdown.totalAmount
      : cardEmiPreview?.referenceTotal ?? Math.round(listing.dailyRate * 7);

    onOpenEmiPlans({
      listing,
      amount: previewAmount,
      days: previewDays,
      isPreviewOnly: !emiEligible,
      selectedBank,
      selectedTenure,
      onSelectPlan: (bank, tenure) => {
        if (!isEmiEligibleBooking(days, breakdown.totalAmount)) {
          setDays(previewDays);
        }
        setPaymentMethod('EASY_EMI');
        setSelectedBank(bank);
        setSelectedTenure(tenure);
      },
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!user) {
      await onSignIn();
      return;
    }

    if (paymentMethod === 'EASY_EMI' && !emiEligible) {
      setError('Easy EMI requires at least 7 days/sessions or ₹3,000+ rental total.');
      return;
    }

    setSubmitting(true);
    try {
      await onConfirmBooking({
        listing,
        ownerPhone: contactInfo?.ownerPhone || '+91 98290 00100',
        fullAddress: contactInfo?.fullAddress || listing.city,
        days: breakdown.days,
        startDate,
        endDate,
        paymentMethod,
        ...(paymentMethod === 'EASY_EMI'
          ? {
              emiBank: selectedBank,
              emiTenureMonths: selectedTenure,
              emiMonthlyAmount: activeEmiPlan.monthlyInstallment,
              emiTotalInterest: activeEmiPlan.totalInterest,
              emiTotalPayable: activeEmiPlan.totalPayable,
            }
          : {}),
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to complete simulated booking.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl my-auto">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0" />
            <h2 id="booking-modal-title" className="text-lg font-display font-bold">
              {isTutor ? 'Tutor Details & Escrow Checkout' : 'Item Details & Escrow Checkout'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="text-slate-400 hover:text-white p-1 rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[85vh] overflow-y-auto">
          {/* Simulated Payment Clear Label */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-3">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-950 leading-relaxed">
              <strong className="font-semibold">Simulated / Demo Payment:</strong> No real UPI, card, or EMI loan is charged. UseBuddy demonstrates full upfront or Easy EMI checkout with 10% commission and 90% return-protected escrow.
            </p>
          </div>

          {/* Item Details Summary */}
          <div className="flex flex-col sm:flex-row sm:items-start gap-4 pb-4 border-b border-slate-200">
            <div className="w-full sm:w-28 h-24 sm:h-24 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
              <ToolVisual
                imageKey={listing.imageKey}
                title={listing.title}
                category={listing.category}
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-xs text-slate-500">
                {listing.category} · {listing.condition} · {listing.brand}
              </p>
              <h3 className="text-base font-display font-bold text-slate-900">
                {listing.title}
              </h3>
              <p className="text-xs font-mono text-slate-500">{listing.specs}</p>
              <p className="text-xs text-slate-600 leading-relaxed">{listing.description}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="text-sm font-semibold text-emerald-700 tabular-nums">
                  {formatINR(listing.dailyRate)} / {listing.rateUnit === 'session' ? 'session' : 'day'}
                </p>
                {cardEmiPreview && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-slate-600 tabular-nums">
                      EMI starts at{' '}
                      <strong className="text-slate-900">
                        {formatINR(cardEmiPreview.startingMonthly)}/month
                      </strong>{' '}
                      • <span className="text-emerald-700 font-semibold">No Cost EMI</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleOpenEmiComparison}
                      className="text-indigo-700 hover:text-indigo-900 font-semibold underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      View EMI Plans
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Owner Contact & Pickup/Service Address */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>Owner Contact &amp; {isTutor ? 'Service' : 'Pickup'} Location</span>
              <span className="text-slate-500 font-normal">Owner: {listing.ownerName}</span>
            </div>

            {loadingContact ? (
              <p className="text-xs text-slate-500">Loading owner contact details...</p>
            ) : contactInfo ? (
              <div className="space-y-1.5 text-xs text-slate-700 pt-1">
                <p className="flex items-center gap-2 tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span className="font-semibold text-slate-900">{contactInfo.ownerPhone}</span>
                </p>
                <p className="flex items-start gap-2 leading-relaxed">
                  <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0 mt-0.5" />
                  <span>{contactInfo.fullAddress}</span>
                </p>
              </div>
            ) : (
              <div className="space-y-1.5 text-xs text-slate-600 pt-1">
                <p className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                  <span>Area: {listing.city}</span>
                </p>
                <p className="text-slate-500">
                  Sign in with Google to view the owner&apos;s phone number and full street address.
                </p>
              </div>
            )}
          </div>

          {/* Duration & Date Controls */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                Quick Duration Presets
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {[3, 7, 14, 30].map((presetDays) => {
                  const active = days === presetDays;
                  return (
                    <button
                      key={presetDays}
                      type="button"
                      onClick={() => setDays(presetDays)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md border tabular-nums whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {presetDays} {isTutor ? 'Sessions' : 'Days'}
                      {presetDays >= 7 ? ' · EMI' : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="rental-start-date"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  {isTutor ? 'First Session Date' : 'Pickup / Start Date'}
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="rental-start-date"
                    type="date"
                    value={startDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="rental-days"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  {isTutor ? 'Number of Sessions / Days' : 'Rental Duration (Days)'}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="rental-days"
                    type="number"
                    min={1}
                    max={90}
                    value={days}
                    onChange={(e) =>
                      setDays(Math.max(1, Math.min(90, Number(e.target.value) || 1)))
                    }
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <span className="text-xs text-slate-500 whitespace-nowrap tabular-nums">
                    End: {endDate}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Method Selector at Checkout */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-700">
                Select Checkout Payment Method (Simulated)
              </h3>
              <button
                type="button"
                onClick={handleOpenEmiComparison}
                className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                View EMI Plans
              </button>
            </div>

            <div className="space-y-2.5">
              {/* Option 1: Pay Full Amount Now */}
              <label
                className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                  paymentMethod === 'FULL_UPFRONT'
                    ? 'border-amber-500 bg-amber-50/40'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'FULL_UPFRONT'}
                    onChange={() => setPaymentMethod('FULL_UPFRONT')}
                    className="mt-1 accent-amber-500 cursor-pointer"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                      <Wallet className="w-4 h-4 text-slate-700 shrink-0" />
                      <span>Pay Full Amount Now (UPI / Card / NetBanking)</span>
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Pay 100% upfront into UseBuddy simulated escrow with zero financing charges.
                    </p>
                  </div>
                </div>
                <span className="text-sm font-mono font-bold text-slate-900 tabular-nums shrink-0">
                  {formatINR(breakdown.totalAmount)}
                </span>
              </label>

              {/* Option 2: Pay via Easy EMI */}
              <div
                className={`rounded-xl border transition-colors ${
                  paymentMethod === 'EASY_EMI'
                    ? 'border-indigo-500 bg-indigo-50/30'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <label className="flex items-start justify-between gap-3 p-3.5 cursor-pointer">
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'EASY_EMI'}
                      onChange={() => setPaymentMethod('EASY_EMI')}
                      className="mt-1 accent-indigo-600 cursor-pointer"
                    />
                    <div>
                      <p className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                        <CreditCard className="w-4 h-4 text-indigo-700 shrink-0" />
                        <span>Pay via Easy EMI (3, 6, 9, or 12 Months)</span>
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Available for 7+ {isTutor ? 'sessions' : 'days'} or ₹3,000+ rentals · 3 &amp; 6m No Cost EMI (0%), 9 &amp; 12m at 14% p.a.
                      </p>
                    </div>
                  </div>
                  {emiEligible && (
                    <span className="text-xs font-mono font-bold text-emerald-700 tabular-nums shrink-0">
                      From {formatINR(calculateEmiPlan(breakdown.totalAmount, 12).monthlyInstallment)}/mo
                    </span>
                  )}
                </label>

                {paymentMethod === 'EASY_EMI' && (
                  <div className="px-4 pb-4 pt-2 border-t border-slate-200/80 space-y-3">
                    {!emiEligible ? (
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-950">
                        <span>
                          Easy EMI unlocks for bookings of <strong>7+ {isTutor ? 'sessions' : 'days'}</strong> or <strong>₹3,000+</strong> rental total.
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDays(Math.max(7, cardEmiPreview?.referenceDays ?? 7))
                          }
                          className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Switch to {Math.max(7, cardEmiPreview?.referenceDays ?? 7)}{' '}
                          {isTutor ? 'Sessions' : 'Days'}
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label
                              htmlFor="emi-bank-select"
                              className="block text-xs font-semibold text-slate-700 mb-1"
                            >
                              Select Bank / EMI Card
                            </label>
                            <div className="relative">
                              <Landmark className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <select
                                id="emi-bank-select"
                                value={selectedBank}
                                onChange={(e) =>
                                  setSelectedBank(e.target.value as EmiBankName)
                                }
                                className="w-full pl-8 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-xs sm:text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                              >
                                {EMI_BANKS.map((bank) => (
                                  <option key={bank.name} value={bank.name}>
                                    {bank.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div>
                            <span className="block text-xs font-semibold text-slate-700 mb-1">
                              Select Tenure
                            </span>
                            <div className="grid grid-cols-4 gap-1.5">
                              {EMI_TENURES.map((tenure) => {
                                const isSelected = selectedTenure === tenure;
                                const isNoCost = tenure === 3 || tenure === 6;
                                return (
                                  <button
                                    key={tenure}
                                    type="button"
                                    onClick={() => setSelectedTenure(tenure)}
                                    className={`py-1.5 px-1 rounded-lg border text-center transition-colors cursor-pointer ${
                                      isSelected
                                        ? 'bg-slate-900 text-white border-slate-900'
                                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                    }`}
                                  >
                                    <div className="text-xs font-bold tabular-nums">
                                      {tenure}m
                                    </div>
                                    <div
                                      className={`text-[10px] ${
                                        isSelected
                                          ? isNoCost
                                            ? 'text-emerald-300'
                                            : 'text-amber-300'
                                          : isNoCost
                                          ? 'text-emerald-700 font-semibold'
                                          : 'text-slate-500'
                                      }`}
                                    >
                                      {isNoCost ? 'No Cost' : '14%'}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        <div className="bg-white border border-slate-200 rounded-lg p-3 grid grid-cols-3 gap-3 text-xs tabular-nums">
                          <div>
                            <p className="text-slate-500">Monthly EMI</p>
                            <p className="font-mono font-bold text-emerald-700 text-sm mt-0.5">
                              {formatINR(activeEmiPlan.monthlyInstallment)}/mo
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-500">
                              {activeEmiPlan.isNoCost ? 'Interest (No Cost)' : 'Interest (14% p.a.)'}
                            </p>
                            <p className="font-mono font-semibold text-slate-900 text-sm mt-0.5">
                              {activeEmiPlan.totalInterest === 0
                                ? '₹0'
                                : formatINR(activeEmiPlan.totalInterest)}
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-500">Total Payable</p>
                            <p className="font-mono font-bold text-slate-900 text-sm mt-0.5">
                              {formatINR(activeEmiPlan.totalPayable)}
                            </p>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* UseBuddy 10% Commission & 90% Escrow Breakdown */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600 pb-2 border-b border-slate-200">
              <span>UseBuddy Escrow Breakdown (Simulated)</span>
              <span className="font-mono">INR (₹)</span>
            </div>

            <div className="flex items-center justify-between text-sm text-slate-700">
              <span>
                {formatINR(listing.dailyRate)} × {breakdown.days}{' '}
                {listing.rateUnit === 'session'
                  ? breakdown.days === 1
                    ? 'session'
                    : 'sessions'
                  : breakdown.days === 1
                  ? 'day'
                  : 'days'}
              </span>
              <span className="font-mono font-semibold tabular-nums">
                {formatINR(breakdown.totalAmount)}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm text-slate-600">
              <span>UseBuddy Platform Commission (10% held)</span>
              <span className="font-mono tabular-nums text-orange-700">
                {formatINR(breakdown.commissionAmount)}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm text-slate-600">
              <span>Owner Payout in Escrow (90% released on return)</span>
              <span className="font-mono tabular-nums text-emerald-700 font-semibold">
                {formatINR(breakdown.ownerPayoutAmount)}
              </span>
            </div>

            <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between gap-2">
              <div>
                <span className="text-sm font-bold text-slate-900 block">
                  {paymentMethod === 'EASY_EMI' && emiEligible
                    ? `Simulated Easy EMI (${selectedBank} · ${selectedTenure}m)`
                    : 'Total Simulated Payment to UseBuddy'}
                </span>
                {paymentMethod === 'EASY_EMI' && emiEligible && (
                  <span className="text-[11px] text-slate-500">
                    Rental value {formatINR(breakdown.totalAmount)} funded into escrow;{' '}
                    {activeEmiPlan.isNoCost ? '0% No Cost EMI' : '14% p.a. reducing EMI'}
                  </span>
                )}
              </div>
              <span className="text-xl font-display font-bold text-emerald-700 tabular-nums shrink-0">
                {paymentMethod === 'EASY_EMI' && emiEligible
                  ? `${formatINR(activeEmiPlan.monthlyInstallment)}/mo`
                  : formatINR(breakdown.totalAmount)}
              </span>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>

            {user ? (
              <button
                type="submit"
                disabled={submitting || (paymentMethod === 'EASY_EMI' && !emiEligible)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Processing Escrow...'
                    : paymentMethod === 'EASY_EMI' && emiEligible
                    ? `Pay ${formatINR(activeEmiPlan.monthlyInstallment)}/mo via EMI (Demo)`
                    : `Pay ${formatINR(breakdown.totalAmount)} (Simulated)`}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-semibold text-sm rounded-lg transition-colors cursor-pointer"
              >
                <span>Sign in with Google to Book</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
