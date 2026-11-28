import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Headset,
  MapPin,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  ActiveView,
  CATEGORY_FALLBACK_IMAGES,
  FEATURED_SAMPLE_PRIORITY,
  HelpDeskTab,
  ITEM_CATEGORIES,
  ItemCategory,
  MAJOR_DELIVERY_CITIES,
  MarketplaceListing,
  formatCityLocality,
  formatINR,
  getCardEmiSummary,
  getListingRating,
} from '../types';
import { ToolVisual } from './ToolVisual';

interface MarketplaceViewProps {
  listings: MarketplaceListing[];
  loadingListings: boolean;
  user: User | null;
  activeEscrowCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: ItemCategory | 'All';
  onSelectCategory: (cat: ItemCategory | 'All') => void;
  selectedCity: string;
  onSelectCity: (city: string) => void;
  onSelectRent: (listing: MarketplaceListing) => void;
  onOpenEmiPlans: (listing: MarketplaceListing, referenceDays: number, referenceAmount: number) => void;
  onDeleteListing: (listing: MarketplaceListing) => Promise<void>;
  onNavigate: (view: ActiveView) => void;
  onOpenHelpDesk: (tab?: HelpDeskTab) => void;
}

type PriceRangeId = 'all' | 'under_500' | '500_1500' | '1500_3000' | 'above_3000';

const ITEMS_PER_PAGE = 12;

function getPageNumbers(currentPage: number, totalPages: number): (number | 'ellipsis')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: (number | 'ellipsis')[] = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < totalPages - 1) pages.push('ellipsis');
  pages.push(totalPages);
  return pages;
}

export const MarketplaceView: React.FC<MarketplaceViewProps> = ({
  listings,
  loadingListings,
  user,
  activeEscrowCount,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  selectedCity,
  onSelectCity,
  onSelectRent,
  onOpenEmiPlans,
  onDeleteListing,
  onNavigate,
  onOpenHelpDesk,
}) => {
  const [priceRange, setPriceRange] = useState<PriceRangeId>('all');
  const [emiOnly, setEmiOnly] = useState(false);
  const [minRating, setMinRating] = useState<number>(0);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [leftBannerSrc, setLeftBannerSrc] = useState('/src/assets/images/sony_a7iii_angled_1795896893974.jpg');
  const [rightBannerSrc, setRightBannerSrc] = useState('/src/assets/images/sheesham_king_bed_1795896895167.jpg');

  const sortedListings = useMemo(() => {
    const copy = [...listings];
    copy.sort((a, b) => {
      if (a.isSample !== b.isSample) return a.isSample ? 1 : -1;
      const pA = FEATURED_SAMPLE_PRIORITY[a.id] ?? 999;
      const pB = FEATURED_SAMPLE_PRIORITY[b.id] ?? 999;
      if (pA !== pB) return pA - pB;
      return a.id.localeCompare(b.id);
    });
    return copy;
  }, [listings]);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const cityNeedle = selectedCity.trim().toLowerCase();

    return sortedListings.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) {
        return false;
      }
      if (selectedCity !== 'All' && !item.city.toLowerCase().includes(cityNeedle)) {
        return false;
      }
      if (priceRange === 'under_500' && item.dailyRate >= 500) return false;
      if (priceRange === '500_1500' && (item.dailyRate < 500 || item.dailyRate > 1500)) return false;
      if (priceRange === '1500_3000' && (item.dailyRate <= 1500 || item.dailyRate > 3000)) return false;
      if (priceRange === 'above_3000' && item.dailyRate <= 3000) return false;

      if (emiOnly && !getCardEmiSummary(item)) {
        return false;
      }

      if (minRating > 0 && getListingRating(item.id).rating < minRating) {
        return false;
      }

      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.specs.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [sortedListings, searchQuery, selectedCategory, selectedCity, priceRange, emiOnly, minRating]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: listings.length };
    for (const cat of ITEM_CATEGORIES) {
      counts[cat.name] = listings.filter((item) => item.category === cat.name).length;
    }
    return counts;
  }, [listings]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, selectedCity, priceRange, emiOnly, minRating]);

  const totalPages = Math.max(1, Math.ceil(filteredListings.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedListings = useMemo(() => {
    const startIdx = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredListings.slice(startIdx, startIdx + ITEMS_PER_PAGE);
  }, [filteredListings, safePage]);

  const pageNumbers = useMemo(
    () => getPageNumbers(safePage, totalPages),
    [safePage, totalPages]
  );

  const handlePageChange = (page: number) => {
    const next = Math.max(1, Math.min(totalPages, page));
    setCurrentPage(next);
    const catalogEl = document.getElementById('catalog');
    if (catalogEl) {
      catalogEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const resetAllFilters = () => {
    onSearchChange('');
    onSelectCategory('All');
    onSelectCity('All');
    setPriceRange('all');
    setEmiOnly(false);
    setMinRating(0);
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'All' ||
    selectedCity !== 'All' ||
    priceRange !== 'all' ||
    emiOnly ||
    minRating > 0;

  const showingStart = filteredListings.length === 0 ? 0 : (safePage - 1) * ITEMS_PER_PAGE + 1;
  const showingEnd = Math.min(safePage * ITEMS_PER_PAGE, filteredListings.length);

  const handleDelete = async (item: MarketplaceListing) => {
    setDeletingId(item.id);
    try {
      await onDeleteListing(item);
    } finally {
      setDeletingId(null);
    }
  };

  const featuredCamera = sortedListings.find((i) => i.id === 'sample_001_sony_a7r4') || sortedListings[0];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-14 space-y-6">
      {/* Dual Side-by-Side Flipkart Promotional Banners */}
      <section aria-label="Featured rental promotions" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left Promo Banner: DSLR & Audio */}
        <div className="bg-gradient-to-r from-[#2874F0] to-[#1A56DB] text-white rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-5 shadow-xs overflow-hidden">
          <div className="space-y-3 flex-1 min-w-0">
            <p className="text-xs font-semibold text-blue-100">
              Cameras &amp; Studio Audio
            </p>
            <h1
              className="text-xl sm:text-2xl font-display font-bold leading-snug"
              style={{ textWrap: 'balance' }}
            >
              Rent Best DSLR &amp; Audio • From ₹450/day • No Cost EMI
            </h1>
            <p className="text-xs text-blue-100 leading-relaxed">
              Sony Alpha A7 III, Canon mirrorless kits, drones &amp; pro microphones with 10% Escrow Protection.
            </p>
            <button
              type="button"
              onClick={() => {
                onSelectCategory('Cameras & Audio');
                document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#FFE500] hover:bg-[#f7dc00] text-slate-950 font-bold text-xs sm:text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Rent DSLR &amp; Audio</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="w-full sm:w-44 h-36 sm:h-36 rounded-xl overflow-hidden bg-white/10 shrink-0 border border-white/20 shadow-sm">
            <img
              src={leftBannerSrc}
              alt="Sony Alpha A7 III angled outdoor camera shot"
              referrerPolicy="no-referrer"
              onError={() => {
                const fallback = CATEGORY_FALLBACK_IMAGES['Cameras & Audio'];
                if (leftBannerSrc !== fallback) setLeftBannerSrc(fallback);
              }}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Right Promo Banner: King Beds & Sofas */}
        <div className="bg-gradient-to-r from-[#FFE500] via-amber-300 to-amber-200 text-slate-950 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-5 shadow-xs overflow-hidden border border-amber-300">
          <div className="space-y-3 flex-1 min-w-0">
            <p className="text-xs font-bold text-slate-800">
              Home Furniture &amp; Bedroom Sets
            </p>
            <h2
              className="text-xl sm:text-2xl font-display font-bold leading-snug text-slate-950"
              style={{ textWrap: 'balance' }}
            >
              Furnish Your Home • King Beds &amp; Sofas • From ₹250/day
            </h2>
            <p className="text-xs text-slate-800 leading-relaxed">
              Solid Sheesham wooden beds, orthopedic mattresses, and ergonomic study desks across Indian cities.
            </p>
            <button
              type="button"
              onClick={() => {
                onSelectCategory('Furniture & Beds');
                document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs sm:text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Explore Furniture</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="w-full sm:w-44 h-36 sm:h-36 rounded-xl overflow-hidden bg-white shrink-0 border border-amber-400/50 shadow-sm">
            <img
              src={rightBannerSrc}
              alt="Solid Sheesham wooden King Bed interior shot"
              referrerPolicy="no-referrer"
              onError={() => {
                const fallback = CATEGORY_FALLBACK_IMAGES['Furniture & Beds'];
                if (rightBannerSrc !== fallback) setRightBannerSrc(fallback);
              }}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Interactive Micro-Pill Trust & Feature Badges */}
      <section
        aria-label="Marketplace quick highlights"
        className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5"
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEmiOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              emiOnly
                ? 'bg-[#2874F0] text-white border-[#2874F0]'
                : 'bg-blue-50/70 text-[#2874F0] border-blue-200 hover:bg-blue-50'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>No Cost EMI</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (featuredCamera) {
                onOpenEmiPlans(featuredCamera, 7, featuredCamera.dailyRate * 7);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Wallet className="w-3.5 h-3.5 text-amber-700" />
            <span>Pay Later</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('escrow')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-[#388E3C] border border-emerald-200 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Escrow Protected ({activeEscrowCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMinRating((prev) => (prev === 4.5 ? 0 : 4.5))}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              minRating === 4.5
                ? 'bg-[#388E3C] text-white border-[#388E3C]'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Verified Owners</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenHelpDesk('chat')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Headset className="w-3.5 h-3.5 text-[#2874F0]" />
            <span>24/7 Help Desk</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('escrow')}
          className="text-xs font-semibold text-[#2874F0] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
        >
          View Active Rentals &amp; Escrow ({activeEscrowCount}) →
        </button>
      </section>

      {/* Main Catalog Workspace: Left Sidebar Filters + Product Grid */}
      <section id="catalog" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Mobile Filter Toggle */}
        <div className="lg:hidden flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#2874F0]" />
            <span>{mobileFiltersOpen ? 'Hide Filters' : 'Filters (Category, City, Price, EMI)'}</span>
          </button>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-xs font-semibold text-[#2874F0] cursor-pointer"
            >
              Clear All
            </button>
          )}
        </div>

        {/* Left Sidebar Filters */}
        <aside
          aria-label="Marketplace filters"
          className={`lg:col-span-3 bg-white border border-slate-200 rounded-xl p-5 space-y-5 ${
            mobileFiltersOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <h2 className="text-sm font-display font-bold text-slate-900">Filters</h2>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-semibold text-[#2874F0] hover:underline cursor-pointer"
              >
                Clear All
              </button>
            )}
          </div>

          {/* 1. Category Filter */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-800">Category</h3>
            <div className="space-y-1.5 text-xs">
              <label className="flex items-center justify-between gap-2 cursor-pointer py-0.5">
                <span className="flex items-center gap-2 text-slate-700">
                  <input
                    type="radio"
                    name="sidebar-category"
                    checked={selectedCategory === 'All'}
                    onChange={() => onSelectCategory('All')}
                    className="accent-[#2874F0]"
                  />
                  <span className={selectedCategory === 'All' ? 'font-semibold text-[#2874F0]' : ''}>
                    All Categories
                  </span>
                </span>
                <span className="text-slate-400 tabular-nums">{categoryCounts.All}</span>
              </label>

              {ITEM_CATEGORIES.map((cat) => (
                <label
                  key={cat.name}
                  className="flex items-center justify-between gap-2 cursor-pointer py-0.5"
                >
                  <span className="flex items-center gap-2 text-slate-700 min-w-0">
                    <input
                      type="radio"
                      name="sidebar-category"
                      checked={selectedCategory === cat.name}
                      onChange={() => onSelectCategory(cat.name)}
                      className="accent-[#2874F0]"
                    />
                    <span
                      className={`truncate ${
                        selectedCategory === cat.name ? 'font-semibold text-[#2874F0]' : ''
                      }`}
                    >
                      {cat.name}
                    </span>
                  </span>
                  <span className="text-slate-400 tabular-nums shrink-0">
                    {categoryCounts[cat.name] || 0}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* 2. City Filter */}
          <div className="space-y-2 pt-4 border-t border-slate-100">
            <label htmlFor="sidebar-city-select" className="block text-xs font-bold text-slate-800">
              City / Delivery Location
            </label>
            <select
              id="sidebar-city-select"
              value={selectedCity}
              onChange={(e) => onSelectCity(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
            >
              <option value="All">All Cities (India)</option>
              {MAJOR_DELIVERY_CITIES.map((cityName) => (
                <option key={cityName} value={cityName}>
                  {cityName}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Daily Rent Price Range */}
          <div className="space-y-2 pt-4 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-800">Daily Rent (₹)</h3>
            <div className="space-y-1.5 text-xs">
              {[
                { id: 'all', label: 'All Prices' },
                { id: 'under_500', label: 'Under ₹500 / day' },
                { id: '500_1500', label: '₹500 – ₹1,500 / day' },
                { id: '1500_3000', label: '₹1,500 – ₹3,000 / day' },
                { id: 'above_3000', label: 'Above ₹3,000 / day' },
              ].map((opt) => (
                <label key={opt.id} className="flex items-center gap-2 cursor-pointer py-0.5 text-slate-700">
                  <input
                    type="radio"
                    name="sidebar-price"
                    checked={priceRange === opt.id}
                    onChange={() => setPriceRange(opt.id as PriceRangeId)}
                    className="accent-[#2874F0]"
                  />
                  <span className={priceRange === opt.id ? 'font-semibold text-[#2874F0]' : ''}>
                    {opt.label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* 4. EMI Availability */}
          <div className="space-y-2 pt-4 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-800">EMI Availability</h3>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer py-0.5">
              <input
                type="checkbox"
                checked={emiOnly}
                onChange={(e) => setEmiOnly(e.target.checked)}
                className="accent-[#2874F0] rounded"
              />
              <span>No Cost EMI Available (3 &amp; 6m)</span>
            </label>
          </div>

          {/* 5. Customer Ratings */}
          <div className="space-y-2 pt-4 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-800">Customer Ratings</h3>
            <div className="space-y-1.5 text-xs">
              {[
                { val: 0, label: 'All Ratings' },
                { val: 4.8, label: '4.8 ★ & above' },
                { val: 4.5, label: '4.5 ★ & above' },
                { val: 4.0, label: '4.0 ★ & above' },
              ].map((opt) => (
                <label key={opt.val} className="flex items-center gap-2 cursor-pointer py-0.5 text-slate-700">
                  <input
                    type="radio"
                    name="sidebar-rating"
                    checked={minRating === opt.val}
                    onChange={() => setMinRating(opt.val)}
                    className="accent-[#2874F0]"
                  />
                  <span className={minRating === opt.val ? 'font-semibold text-[#2874F0]' : ''}>
                    {opt.label}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Product Grid & Pagination */}
        <div className="lg:col-span-9 space-y-4">
          {/* Results Summary Bar */}
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <p className="tabular-nums">
              Showing <strong className="text-slate-900">{showingStart}–{showingEnd}</strong> of{' '}
              <strong className="text-slate-900">{filteredListings.length}</strong> rentals
              {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
              {selectedCity !== 'All' ? ` · ${selectedCity}` : ''}
              {totalPages > 1 ? ` · Page ${safePage} of ${totalPages}` : ''}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="font-semibold text-[#2874F0] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                Reset Filters
              </button>
            )}
          </div>

          {loadingListings ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse"
                >
                  <div className="aspect-[4/3] bg-slate-200" />
                  <div className="p-4 space-y-3">
                    <div className="h-3 bg-slate-200 rounded w-1/2" />
                    <div className="h-5 bg-slate-200 rounded w-4/5" />
                    <div className="h-4 bg-slate-200 rounded w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredListings.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
              <h3 className="text-lg font-display font-bold text-slate-900 mb-2">
                No matching rentals found
              </h3>
              <p className="text-sm text-slate-600 mb-6">
                Try clearing your search query or adjusting the city, price, or rating filters.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-4 py-2 bg-[#2874F0] hover:bg-[#1c5fd4] text-white font-semibold text-sm rounded-lg transition-colors cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {paginatedListings.map((item) => {
                  const isTutor = item.category === 'Teachers & Tutors';
                  const isOwnUserListing = Boolean(user && !item.isSample && item.ownerId === user.uid);
                  const isRented = item.availability === 'rented';
                  const emiSummary = getCardEmiSummary(item);
                  const { rating, reviewCount } = getListingRating(item.id);
                  const ratePct = Math.round((item.dailyRate / item.originalPrice) * 100);

                  return (
                    <article
                      key={item.id}
                      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <div>
                        {/* 4:3 Multi-Angle Product Photo */}
                        <div className="aspect-[4/3] bg-slate-100 border-b border-slate-100">
                          <ToolVisual
                            imageKey={item.imageKey}
                            title={item.title}
                            category={item.category}
                            itemId={item.id}
                          />
                        </div>

                        <div className="p-4 space-y-2">
                          {/* Category + Rating Badge */}
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-slate-500 truncate">
                              {item.category}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#388E3C] text-white text-[11px] font-bold tabular-nums">
                                <span>{rating.toFixed(1)}</span>
                                <Star className="w-2.5 h-2.5 fill-white" />
                              </span>
                              <span className="text-[11px] text-slate-400 tabular-nums">
                                ({reviewCount})
                              </span>
                            </div>
                          </div>

                          {/* Product Title */}
                          <h2 className="text-sm sm:text-base font-display font-bold text-slate-900 leading-snug line-clamp-2">
                            {item.title}
                          </h2>

                          {/* Localized Area Tag */}
                          <div className="flex items-center gap-1 text-xs font-medium text-slate-600">
                            <MapPin className="w-3.5 h-3.5 text-[#2874F0] shrink-0" />
                            <span className="truncate">{formatCityLocality(item.city)}</span>
                          </div>

                          {/* Specs */}
                          <p className="text-[11px] font-mono text-slate-500 truncate">
                            {item.specs}
                          </p>

                          {/* Flipkart Pricing Block */}
                          <div className="pt-1 space-y-1">
                            <div className="flex items-baseline gap-2 flex-wrap">
                              <span className="text-lg sm:text-xl font-display font-bold text-slate-950 tabular-nums">
                                {formatINR(item.dailyRate)}
                                <span className="text-xs font-medium text-slate-500">
                                  /{item.rateUnit === 'session' ? 'session' : 'day'}
                                </span>
                              </span>
                              <span className="text-xs text-slate-400 line-through tabular-nums">
                                {formatINR(item.originalPrice)}
                              </span>
                            </div>

                            <p className="text-[11px] font-semibold text-[#388E3C]">
                              {isTutor
                                ? 'Verified Tutor • 10% Escrow Protected'
                                : `${ratePct}% Daily Deal • 10% Escrow Protected`}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Footer Action + EMI Line */}
                      <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-2.5">
                        {emiSummary && (
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-slate-600 tabular-nums truncate">
                              No Cost EMI starts at{' '}
                              <strong className="text-slate-900">
                                {formatINR(emiSummary.startingMonthly)}/mo
                              </strong>
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onOpenEmiPlans(
                                  item,
                                  emiSummary.referenceDays,
                                  emiSummary.referenceTotal
                                )
                              }
                              className="text-[#2874F0] hover:underline font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              View EMI Plans
                            </button>
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-2">
                          {isOwnUserListing && !isRented ? (
                            <button
                              type="button"
                              onClick={() => handleDelete(item)}
                              disabled={deletingId === item.id}
                              aria-label={`Remove ${item.title}`}
                              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-500 truncate">
                              {item.ownerName}
                            </span>
                          )}

                          <button
                            type="button"
                            disabled={isRented}
                            onClick={() => onSelectRent(item)}
                            className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                              isRented
                                ? 'bg-slate-100 text-slate-500 cursor-not-allowed'
                                : isTutor
                                ? 'bg-[#2874F0] hover:bg-[#1c5fd4] text-white cursor-pointer shadow-2xs'
                                : 'bg-[#FF9F00] hover:bg-[#f29600] text-slate-950 cursor-pointer shadow-2xs'
                            }`}
                          >
                            {isRented
                              ? 'Currently Booked'
                              : isTutor
                              ? 'Book Session'
                              : 'Rent Now'}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <nav
                  aria-label="Catalog pagination"
                  className="bg-white border border-slate-200 rounded-xl px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-4"
                >
                  <p className="text-xs text-slate-500 tabular-nums">
                    Page <strong className="text-slate-800">{safePage}</strong> of{' '}
                    <strong className="text-slate-800">{totalPages}</strong> ({filteredListings.length} total items)
                  </p>

                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handlePageChange(safePage - 1)}
                      disabled={safePage === 1}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Previous</span>
                    </button>

                    {pageNumbers.map((entry, idx) =>
                      entry === 'ellipsis' ? (
                        <span
                          key={`ellipsis-${idx}`}
                          className="px-2 py-1 text-xs font-semibold text-slate-400 select-none"
                        >
                          …
                        </span>
                      ) : (
                        <button
                          key={entry}
                          type="button"
                          onClick={() => handlePageChange(entry)}
                          aria-current={entry === safePage ? 'page' : undefined}
                          className={`min-w-[36px] h-9 px-2.5 text-xs font-semibold rounded-lg border tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            entry === safePage
                              ? 'bg-[#2874F0] text-white border-[#2874F0] shadow-2xs'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {entry}
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      onClick={() => handlePageChange(safePage + 1)}
                      disabled={safePage === totalPages}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </nav>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
};
