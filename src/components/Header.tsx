import React, { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  BedDouble,
  Camera,
  ChevronDown,
  ChevronRight,
  GraduationCap,
  Home,
  Laptop,
  LayoutGrid,
  LogIn,
  LogOut,
  MapPin,
  PlusCircle,
  Search,
  ShoppingBag,
  Wrench,
  X,
} from 'lucide-react';
import {
  ActiveView,
  ItemCategory,
  MAJOR_DELIVERY_CITIES,
} from '../types';

interface HeaderProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onRequestExit: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: ItemCategory | 'All';
  onSelectCategory: (cat: ItemCategory | 'All') => void;
  selectedCity: string;
  onSelectCity: (city: string) => void;
  activeEscrowCount: number;
}

const CATEGORY_STRIP: {
  id: ItemCategory | 'All';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'All', label: 'For You', icon: LayoutGrid },
  { id: 'Cameras & Audio', label: 'Cameras & Audio', icon: Camera },
  { id: 'Laptops & Electronics', label: 'Laptops & TVs', icon: Laptop },
  { id: 'Furniture & Beds', label: 'Furniture & Beds', icon: BedDouble },
  { id: 'Tools & Equipment', label: 'Tools & Equipment', icon: Wrench },
  { id: 'Teachers & Tutors', label: 'Teachers & Tutors', icon: GraduationCap },
  { id: 'Home & Lifestyle', label: 'Home & Lifestyle', icon: Home },
];

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onNavigate,
  user,
  authLoading,
  onSignIn,
  onSignOut,
  onRequestExit,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  selectedCity,
  onSelectCity,
  activeEscrowCount,
}) => {
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.photoURL]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setCityPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const locationDisplay =
    selectedCity === 'All' ? 'Jaipur, India' : `${selectedCity}, India`;

  const handleCategoryClick = (cat: ItemCategory | 'All') => {
    onSelectCategory(cat);
    if (activeView !== 'marketplace') {
      onNavigate('marketplace');
    }
  };

  const handleSearchInput = (value: string) => {
    onSearchChange(value);
    if (activeView !== 'marketplace' && value.trim().length > 0) {
      onNavigate('marketplace');
    }
  };

  return (
    <>
      {/* Sticky Flipkart-Style White Header */}
      <div className="sticky top-0 z-40 bg-white shadow-xs">
        {/* Top Utility Strip */}
        <div className="bg-slate-50 border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-10 flex items-center justify-between gap-3 text-xs">
            {/* Left: Yellow UseBuddy Pill Badge + Soft Rentals Toggle */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onSelectCategory('All');
                  onNavigate('marketplace');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFE500] hover:bg-[#f7dc00] text-slate-950 font-display font-extrabold text-xs tracking-tight shadow-2xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>UseBuddy</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('marketplace')}
                className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-200/80 hover:bg-slate-200 text-slate-800 font-semibold text-[11px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Rentals
              </button>
            </div>

            {/* Right: Delivery Location Picker + Exit Site */}
            <div className="flex items-center gap-4 min-w-0">
              <div className="relative" ref={pickerRef}>
                <button
                  type="button"
                  onClick={() => setCityPickerOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-slate-700 hover:text-[#2874F0] font-medium transition-colors truncate cursor-pointer"
                  aria-expanded={cityPickerOpen}
                >
                  <MapPin className="w-3.5 h-3.5 text-[#2874F0] shrink-0" />
                  <span className="truncate">
                    Location: <strong className="text-slate-900">{locationDisplay}</strong>
                    <span className="hidden sm:inline text-slate-500">
                      {' '}
                      • Select delivery location
                    </span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:inline" />
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 sm:hidden" />
                </button>

                {cityPickerOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-xl p-2 z-50">
                    <div className="px-2.5 py-1.5 border-b border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">
                        Select Delivery City
                      </span>
                      <button
                        type="button"
                        onClick={() => setCityPickerOpen(false)}
                        aria-label="Close city selector"
                        className="text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="max-h-64 overflow-y-auto py-1 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCity('All');
                          setCityPickerOpen(false);
                          if (activeView !== 'marketplace') onNavigate('marketplace');
                        }}
                        className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          selectedCity === 'All'
                            ? 'bg-blue-50 text-[#2874F0] font-semibold'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        All India Cities
                      </button>
                      {MAJOR_DELIVERY_CITIES.map((cityName) => (
                        <button
                          key={cityName}
                          type="button"
                          onClick={() => {
                            onSelectCity(cityName);
                            setCityPickerOpen(false);
                            if (activeView !== 'marketplace') onNavigate('marketplace');
                          }}
                          className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            selectedCity === cityName
                              ? 'bg-blue-50 text-[#2874F0] font-semibold'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {cityName}, India
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onRequestExit}
                className="text-slate-500 hover:text-[#2874F0] underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Exit Site
              </button>
            </div>
          </div>
        </div>

        {/* Main White Navigation & Search Header */}
        <header className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap lg:flex-nowrap items-center justify-between gap-3 sm:gap-5">
            {/* Search Bar (Flipkart Royal Blue Border) */}
            <div className="order-3 lg:order-1 w-full lg:flex-1 lg:max-w-2xl">
              <div className="relative">
                <Search className="w-4 h-4 text-[#2874F0] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => handleSearchInput(e.target.value)}
                  placeholder="Search for Cameras, Laptops, Beds, Tutors, Tools and More"
                  aria-label="Search for Cameras, Laptops, Beds, Tutors, Tools and More"
                  className="w-full pl-10 pr-9 py-2 bg-white border-[1.5px] border-[#2874F0] rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2874F0]/25"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Navigation Actions */}
            <nav
              aria-label="Primary Navigation"
              className="order-1 lg:order-2 flex items-center gap-4 sm:gap-6 shrink-0"
            >
              <button
                type="button"
                onClick={() => onNavigate('marketplace')}
                className={`py-1.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeView === 'marketplace'
                    ? 'text-[#2874F0] underline underline-offset-8 decoration-2'
                    : 'text-slate-700 hover:text-[#2874F0]'
                }`}
              >
                Rent an Item
              </button>

              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className={`inline-flex items-center gap-1.5 py-1.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeView === 'upload'
                    ? 'text-[#2874F0] underline underline-offset-8 decoration-2'
                    : 'text-slate-700 hover:text-[#2874F0]'
                }`}
              >
                <PlusCircle className="w-4 h-4 hidden sm:inline" />
                <span>List an Item</span>
              </button>
            </nav>

            {/* Right Auth + Cart/Bag + Subtle Exit */}
            <div className="order-2 lg:order-3 flex items-center gap-2.5 sm:gap-3 shrink-0">
              {authLoading ? (
                <div className="h-9 w-24 bg-slate-100 rounded-lg animate-pulse" />
              ) : user ? (
                <div className="flex items-center gap-2">
                  <div className="hidden xl:flex items-center gap-2 text-xs text-slate-700">
                    {user.photoURL && !avatarError ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || 'User'}
                        referrerPolicy="no-referrer"
                        onError={() => setAvatarError(true)}
                        className="w-7 h-7 rounded-full border border-slate-200 object-cover"
                      />
                    ) : (
                      <span className="w-7 h-7 rounded-full bg-[#2874F0] text-white flex items-center justify-center font-semibold">
                        {(user.displayName || 'U')[0]}
                      </span>
                    )}
                    <span className="max-w-[110px] truncate font-medium">
                      {user.displayName || user.email}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#2874F0] hover:bg-[#1c5fd4] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-2xs"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Login</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onNavigate('escrow')}
                aria-label="Active Rentals & Escrow Bag"
                className={`relative inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'escrow'
                    ? 'bg-blue-50 text-[#2874F0] border-[#2874F0]/40'
                    : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <ShoppingBag className="w-4 h-4 text-[#2874F0]" />
                <span className="hidden sm:inline">Bag</span>
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#FFE500] text-slate-950 text-[11px] font-bold tabular-nums">
                  {activeEscrowCount}
                </span>
              </button>
            </div>
          </div>
        </header>
      </div>

      {/* Horizontal Category Icon Strip */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 overflow-x-auto">
          <div
            role="tablist"
            aria-label="Category icon strip"
            className="flex items-center justify-between gap-2 sm:gap-6 min-w-max py-2"
          >
            {CATEGORY_STRIP.map((cat) => {
              const IconComp = cat.icon;
              const isActive =
                activeView === 'marketplace' && selectedCategory === cat.id;

              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleCategoryClick(cat.id)}
                  className={`relative flex flex-col items-center gap-1 px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-[#2874F0]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <IconComp
                    className={`w-5 h-5 stroke-[1.75] ${
                      isActive ? 'text-[#2874F0]' : 'text-slate-600'
                    }`}
                  />
                  <span>{cat.label}</span>
                  {isActive && (
                    <span className="absolute -bottom-2 left-2 right-2 h-0.5 bg-[#2874F0] rounded-full" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
};
