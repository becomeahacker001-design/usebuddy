import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  LogIn,
  MapPin,
  Phone,
  Upload,
} from 'lucide-react';
import {
  INDIAN_CITY_AREAS,
  ITEM_CATEGORIES,
  ITEM_CONDITIONS,
  ItemCategory,
  ItemCondition,
  MarketplaceListing,
  RateUnit,
  formatINR,
  getAllowedDailyRange,
  validateListingRate,
} from '../types';
import { ToolVisual } from './ToolVisual';

interface ListItemViewProps {
  user: User | null;
  onSignIn: () => Promise<void>;
  onCreateListing: (
    listing: Omit<
      MarketplaceListing,
      'id' | 'ownerId' | 'ownerName' | 'availability' | 'isSample' | 'isActive' | 'createdAt' | 'updatedAt'
    >,
    contact: {
      ownerPhone: string;
      fullAddress: string;
    }
  ) => Promise<void>;
  onCancel: () => void;
}

const IMAGE_PRESETS: { key: string; label: string; category: ItemCategory }[] = [
  {
    key: '/src/assets/images/sony_a7iii_angled_1795896893974.jpg',
    label: 'Sony Alpha A7 III Angled Outdoor Shot',
    category: 'Cameras & Audio',
  },
  {
    key: '/src/assets/images/dji_drone_kit_1795897407085.jpg',
    label: 'DJI Aerial Drone & Controller Kit Photo',
    category: 'Cameras & Audio',
  },
  {
    key: '/src/assets/images/studio_mic_audio_1795897407681.jpg',
    label: 'Studio Condenser Mic & Interface Photo',
    category: 'Cameras & Audio',
  },
  {
    key: '/src/assets/images/item_dslr_camera_1795895742093.jpg',
    label: 'DSLR Camera & Studio Tripod Photo',
    category: 'Cameras & Audio',
  },
  {
    key: '/src/assets/images/macbook_pro_sideangle_1795896894139.jpg',
    label: 'MacBook Pro 14" Side-Angle Desk Shot',
    category: 'Laptops & Electronics',
  },
  {
    key: '/src/assets/images/gaming_ps5_projector_1795897408037.jpg',
    label: 'PS5 Console & 4K Home Projector Photo',
    category: 'Laptops & Electronics',
  },
  {
    key: '/src/assets/images/item_macbook_laptop_1795895742159.jpg',
    label: 'Pro Laptop Studio Photo',
    category: 'Laptops & Electronics',
  },
  {
    key: '/src/assets/images/lg_4k_smart_tv_1795896895682.jpg',
    label: 'LG 55" 4K Smart TV Living Room Shot',
    category: 'Laptops & Electronics',
  },
  {
    key: '/src/assets/images/item_smart_tv_1795895743542.jpg',
    label: '55-inch Smart TV Front View Photo',
    category: 'Laptops & Electronics',
  },
  {
    key: '/src/assets/images/sheesham_king_bed_1795896895167.jpg',
    label: 'Solid Sheesham King Bed Sunlit Shot',
    category: 'Furniture & Beds',
  },
  {
    key: '/src/assets/images/ergonomic_chair_desk_1795897409206.jpg',
    label: 'Ergonomic Office Chair & Study Desk Photo',
    category: 'Furniture & Beds',
  },
  {
    key: '/src/assets/images/item_king_bed_1795895743162.jpg',
    label: 'King Size Teak Bed Photo',
    category: 'Furniture & Beds',
  },
  {
    key: '/src/assets/images/bosch_drill_highangle_1795896896197.jpg',
    label: 'Bosch 18V Drill Kit High-Angle Shot',
    category: 'Tools & Equipment',
  },
  {
    key: '/src/assets/images/tool_rotary_hammer_drill_1795894837258.jpg',
    label: 'Rotary Hammer Drill Kit Photo',
    category: 'Tools & Equipment',
  },
  {
    key: '/src/assets/images/tool_torque_wrench_set_1795894836273.jpg',
    label: 'Torque Wrench & Socket Set Photo',
    category: 'Tools & Equipment',
  },
  {
    key: '/src/assets/images/math_tutor_candid_1795896895835.jpg',
    label: 'Home Tutor Candid Study Table Shot',
    category: 'Teachers & Tutors',
  },
  {
    key: '/src/assets/images/item_home_tutor_1795895744165.jpg',
    label: 'Home Tutor & Study Desk Photo',
    category: 'Teachers & Tutors',
  },
  {
    key: '/src/assets/images/guitar_party_speaker_1795897409713.jpg',
    label: 'Acoustic Guitar & Party Speaker Photo',
    category: 'Home & Lifestyle',
  },
  {
    key: '/src/assets/images/camping_tent_outdoor_1795897408795.jpg',
    label: 'Waterproof Camping Tent Outdoor Photo',
    category: 'Home & Lifestyle',
  },
  {
    key: '/src/assets/images/item_home_lifestyle_1795895743440.jpg',
    label: 'Espresso & Fitness Gear Photo',
    category: 'Home & Lifestyle',
  },
];

export const ListItemView: React.FC<ListItemViewProps> = ({
  user,
  onSignIn,
  onCreateListing,
  onCancel,
}) => {
  const [title, setTitle] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Cameras & Audio');
  const [condition, setCondition] = useState<ItemCondition>('Like New');
  const [city, setCity] = useState('Jaipur · Malviya Nagar');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [specs, setSpecs] = useState('');
  const [description, setDescription] = useState('');
  const [originalPriceInput, setOriginalPriceInput] = useState('25000');
  const [dailyRateInput, setDailyRateInput] = useState('3000');
  const [rateUnit, setRateUnit] = useState<RateUnit>('day');
  const [imageKey, setImageKey] = useState(IMAGE_PRESETS[0].key);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isTutor = category === 'Teachers & Tutors';
  const baseValue = Number(originalPriceInput) || 0;
  const dailyRate = Number(dailyRateInput) || 0;

  const allowedRange = useMemo(
    () => getAllowedDailyRange(baseValue),
    [baseValue]
  );

  const rateValidation = useMemo(
    () => validateListingRate(category, baseValue, dailyRate),
    [category, baseValue, dailyRate]
  );

  const handleCategoryChange = (nextCat: ItemCategory) => {
    setCategory(nextCat);
    const matching = IMAGE_PRESETS.find((p) => p.category === nextCat);
    if (matching) setImageKey(matching.key);

    if (nextCat === 'Teachers & Tutors') {
      setCondition('Verified Instructor');
      setRateUnit('session');
      setOriginalPriceInput('2000');
      setDailyRateInput('1000');
    } else {
      if (condition === 'Verified Instructor') {
        setCondition('Like New');
      }
      setRateUnit('day');
    }
  };

  const applyRatePercentage = (pct: number) => {
    if (baseValue >= 500) {
      setDailyRateInput(String(Math.round(baseValue * pct)));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!user) {
      await onSignIn();
      return;
    }

    if (!rateValidation.valid) {
      setSubmitError(rateValidation.message);
      return;
    }

    if (ownerPhone.trim().length < 8) {
      setSubmitError('Please enter a valid Owner Phone / WhatsApp Number (8+ characters).');
      return;
    }

    if (city.trim().length < 2 || fullAddress.trim().length < 8) {
      setSubmitError('Please enter both City / Area and a complete Pickup or Service Address.');
      return;
    }

    if (title.trim().length < 3 || brand.trim().length < 1 || description.trim().length < 10) {
      setSubmitError('Please provide a complete title (3+ chars), brand/name, and description (10+ chars).');
      return;
    }

    setSubmitting(true);
    try {
      await onCreateListing(
        {
          title: title.trim(),
          brand: brand.trim(),
          category,
          condition,
          city: city.trim(),
          specs: specs.trim() || `${brand.trim()} · ${condition}`,
          description: description.trim(),
          originalPrice: Math.round(baseValue),
          dailyRate: Math.round(dailyRate),
          rateUnit: isTutor ? rateUnit : 'day',
          imageKey,
        },
        {
          ownerPhone: ownerPhone.trim(),
          fullAddress: fullAddress.trim(),
        }
      );
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Could not publish listing.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-16">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-orange-700 mb-1.5">
            Cameras · Electronics · Furniture · Tools · Tutors · Lifestyle
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-slate-900">
            List an Item or Tutoring Service
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Physical items follow fair 10%–15% daily pricing in ₹. Teachers &amp; Tutors enjoy flexible daily or per-session rates.
          </p>
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="text-sm font-semibold text-slate-600 hover:text-slate-900 underline underline-offset-4 self-start sm:self-auto cursor-pointer"
        >
          Back to Marketplace
        </button>
      </div>

      {!user && (
        <div className="bg-slate-900 text-white rounded-xl p-5 mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-display font-bold">Sign in with Google to publish a listing</h2>
            <p className="text-xs text-slate-300 mt-1">
              Listings, contact numbers, and pickup addresses save permanently to Firebase Firestore.
            </p>
          </div>
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors shrink-0 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign in with Google</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form Column */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <label htmlFor="item-title" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Item Name or Service Title
              </label>
              <input
                id="item-title"
                type="text"
                required
                minLength={3}
                maxLength={110}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Canon EOS R6 DSLR Kit, King Teak Bed, or Physics Home Tutor"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label htmlFor="item-brand" className="block text-xs font-semibold text-slate-700 mb-1.5">
                {isTutor ? 'Instructor / Coaching Name' : 'Brand / Manufacturer'}
              </label>
              <input
                id="item-brand"
                type="text"
                required
                maxLength={60}
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder={isTutor ? 'e.g. Prof. Rahul Verma' : 'e.g. Sony, Apple, Samsung, Bosch'}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label htmlFor="item-category" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Category
              </label>
              <select
                id="item-category"
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as ItemCategory)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="item-condition" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Condition / Verification
              </label>
              <select
                id="item-condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value as ItemCondition)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {ITEM_CONDITIONS.map((cond) => (
                  <option key={cond} value={cond}>
                    {cond}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="item-specs" className="block text-xs font-semibold text-slate-700 mb-1.5">
                {isTutor ? 'Subjects, Grades & Format' : 'Key Specifications'}
              </label>
              <input
                id="item-specs"
                type="text"
                required
                maxLength={160}
                value={specs}
                onChange={(e) => setSpecs(e.target.value)}
                placeholder={
                  isTutor
                    ? 'e.g. Math & Science · Classes 9–12 · 90 min'
                    : 'e.g. 4K UHD · 16GB RAM · Includes Charger'
                }
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="item-desc" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Description &amp; Included Accessories / Syllabus
              </label>
              <textarea
                id="item-desc"
                rows={3}
                required
                minLength={10}
                maxLength={600}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe condition, included cables/accessories, or teaching approach and timings..."
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* Required Contact & Address Section */}
          <div className="pt-4 border-t border-slate-200 space-y-4">
            <div>
              <h2 className="text-base font-display font-bold text-slate-900">
                Contact &amp; Pickup / Service Address
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                City / Area is displayed on the marketplace card. Phone number and full street address are shared in the booking details and Active Rentals &amp; Escrow receipt.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="owner-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Owner Phone / WhatsApp Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="owner-phone"
                    type="tel"
                    required
                    minLength={8}
                    maxLength={25}
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full pl-10 pr-3.5 py-2.5 border border-slate-300 rounded-lg text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="item-city" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  City / Area
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="item-city"
                    list="city-area-suggestions"
                    required
                    minLength={2}
                    maxLength={80}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Jaipur · Malviya Nagar"
                    className="w-full pl-10 pr-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <datalist id="city-area-suggestions">
                    {INDIAN_CITY_AREAS.map((area) => (
                      <option key={area} value={area} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="full-address" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Pickup or Service Address
                </label>
                <textarea
                  id="full-address"
                  rows={2}
                  required
                  minLength={8}
                  maxLength={260}
                  value={fullAddress}
                  onChange={(e) => setFullAddress(e.target.value)}
                  placeholder="House / Flat No., Street, Landmark, City, State, PIN Code"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>
          </div>

          {/* Pricing Section */}
          <div className="pt-4 border-t border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-display font-bold text-slate-900">
                  Pricing &amp; {isTutor ? 'Flexible Tutor Rate' : '10%–15% Daily Rate Validation'} (₹)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isTutor
                    ? 'Teachers & Tutors can set any flexible daily or per-session rate between ₹200 and ₹50,000.'
                    : 'Physical items must be priced between 10% and 15% of the Item Value / Base Rate per day.'}
                </p>
              </div>

              {isTutor && (
                <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start">
                  <button
                    type="button"
                    onClick={() => setRateUnit('session')}
                    className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      rateUnit === 'session'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    Per Session
                  </button>
                  <button
                    type="button"
                    onClick={() => setRateUnit('day')}
                    className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      rateUnit === 'day'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    Per Day
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="base-value" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Item Value / Base Rate (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono text-slate-500">
                    ₹
                  </span>
                  <input
                    id="base-value"
                    type="number"
                    min={isTutor ? 200 : 500}
                    max={5000000}
                    required
                    value={originalPriceInput}
                    onChange={(e) => setOriginalPriceInput(e.target.value)}
                    className="w-full pl-8 pr-3.5 py-2.5 border border-slate-300 rounded-lg text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                {!isTutor && baseValue >= 500 && (
                  <p className="text-xs text-slate-500 tabular-nums mt-1.5">
                    Allowed daily rate: <strong className="text-slate-800">{formatINR(allowedRange.min)}</strong> to{' '}
                    <strong className="text-slate-800">{formatINR(allowedRange.max)}</strong>/day
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="daily-rate" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {isTutor
                    ? `Tutor Rate (₹ / ${rateUnit})`
                    : 'Daily Rental Rate (₹ / day)'}
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono text-slate-500">
                    ₹
                  </span>
                  <input
                    id="daily-rate"
                    type="number"
                    min={50}
                    required
                    value={dailyRateInput}
                    onChange={(e) => setDailyRateInput(e.target.value)}
                    className={`w-full pl-8 pr-3.5 py-2.5 border rounded-lg text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 ${
                      rateValidation.valid
                        ? 'border-emerald-400 focus:ring-emerald-500'
                        : 'border-red-400 focus:ring-red-500'
                    }`}
                  />
                </div>

                {!isTutor && baseValue >= 500 && (
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-xs text-slate-500">Quick-fill:</span>
                    {[
                      { label: '10%', val: 0.10 },
                      { label: '12.5%', val: 0.125 },
                      { label: '15%', val: 0.15 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => applyRatePercentage(preset.val)}
                        className="px-2 py-1 text-xs font-mono font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded transition-colors cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div
              className={`p-3.5 rounded-xl border flex items-start gap-2.5 text-xs ${
                rateValidation.valid
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {rateValidation.valid ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              )}
              <span className="font-medium leading-relaxed">{rateValidation.message}</span>
            </div>
          </div>

          {/* Preview Visual */}
          <div className="pt-4 border-t border-slate-200">
            <label htmlFor="item-visual" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Listing Preview Photo
            </label>
            <select
              id="item-visual"
              value={imageKey}
              onChange={(e) => setImageKey(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {IMAGE_PRESETS.map((preset) => (
                <option key={preset.key} value={preset.key}>
                  {preset.label} ({preset.category})
                </option>
              ))}
            </select>
          </div>

          {submitError && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {submitError}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !rateValidation.valid}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>{submitting ? 'Publishing...' : 'Publish Listing'}</span>
            </button>
          </div>
        </form>

        {/* Live Card Preview & Payout Explainer */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
              <p className="text-xs font-semibold text-slate-600">Live Marketplace Preview</p>
            </div>
            <div className="aspect-[4/3] bg-slate-100">
              <ToolVisual
                imageKey={imageKey}
                title={title || 'Item Preview'}
                category={category}
              />
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500 mb-1.5">
                {category} · {condition}
              </p>
              <h3 className="text-base font-display font-bold text-slate-900 mb-1.5">
                {title || 'Your Item or Service Title'}
              </h3>
              <p className="flex items-center gap-1.5 text-xs text-slate-700 mb-2">
                <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                <span>{city || 'City / Area'}</span>
              </p>
              <p className="text-xs font-mono text-slate-500 mb-3">
                {specs || 'Key specifications appear here'}
              </p>
              <div className="flex items-baseline justify-between pt-3 border-t border-slate-100">
                <div>
                  <span className="text-lg font-display font-bold text-emerald-700 tabular-nums">
                    {dailyRate > 0 ? formatINR(dailyRate) : '₹0'}
                  </span>
                  <span className="text-xs text-slate-500">
                    /{isTutor ? rateUnit : 'day'}
                  </span>
                </div>
                <span className="text-xs text-slate-500 tabular-nums">
                  Base {baseValue > 0 ? formatINR(baseValue) : '₹0'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 text-white rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-display font-bold text-amber-400">
              Owner Payout &amp; 10% Commission
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Renters pay 100% to UseBuddy upfront (simulated). UseBuddy holds its 10% commission and releases 90% to you after return/completion is confirmed.
            </p>
            {rateValidation.valid && (
              <div className="pt-2 border-t border-slate-800 space-y-1.5 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-400">Rate (100%)</span>
                  <span className="font-mono">{formatINR(dailyRate)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">UseBuddy Commission (10%)</span>
                  <span className="font-mono text-amber-400">-{formatINR(Math.round(dailyRate * 0.10))}</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span className="text-emerald-400">Your Payout (90%)</span>
                  <span className="font-mono text-emerald-400">
                    {formatINR(dailyRate - Math.round(dailyRate * 0.10))}
                  </span>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
};
