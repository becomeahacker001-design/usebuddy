export type ItemCategory =
  | 'Cameras & Audio'
  | 'Laptops & Electronics'
  | 'Furniture & Beds'
  | 'Tools & Equipment'
  | 'Teachers & Tutors'
  | 'Home & Lifestyle';

export type ItemCondition =
  | 'Like New'
  | 'Well Maintained'
  | 'Industrial Grade'
  | 'Verified Instructor';

export type RateUnit = 'day' | 'session';

export type ActiveView = 'marketplace' | 'upload' | 'escrow';

export type PaymentMethodType = 'FULL_UPFRONT' | 'EASY_EMI';

export type EmiTenureMonths = 3 | 6 | 9 | 12;

export type EmiBankName =
  | 'HDFC Bank'
  | 'ICICI Bank'
  | 'SBI Card'
  | 'Axis Bank'
  | 'Bajaj Finserv EMI Card';

export interface EmiPlanCalculation {
  months: EmiTenureMonths;
  isNoCost: boolean;
  annualInterestRate: number;
  monthlyInstallment: number;
  totalInterest: number;
  totalPayable: number;
}

export interface MarketplaceListing {
  id: string;
  title: string;
  brand: string;
  category: ItemCategory;
  description: string;
  specs: string;
  condition: ItemCondition;
  city: string;
  originalPrice: number;
  dailyRate: number;
  rateUnit: RateUnit;
  imageKey: string;
  ownerId: string;
  ownerName: string;
  availability: 'available' | 'rented';
  isSample: boolean;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ListingContact {
  listingId: string;
  ownerId: string;
  ownerPhone: string;
  fullAddress: string;
  updatedAt?: unknown;
}

export interface RentalRecord {
  id: string;
  listingId: string;
  itemTitle: string;
  itemCategory: ItemCategory;
  itemImageKey: string;
  ownerId: string;
  ownerName: string;
  ownerPhone: string;
  city: string;
  fullAddress: string;
  renterId: string;
  renterName: string;
  days: number;
  dailyRate: number;
  rateUnit: RateUnit;
  totalAmount: number;
  commissionAmount: number;
  ownerPayoutAmount: number;
  paymentMode: 'SIMULATED_ESCROW';
  paymentMethod?: PaymentMethodType;
  emiBank?: EmiBankName;
  emiTenureMonths?: EmiTenureMonths;
  emiMonthlyAmount?: number;
  emiTotalInterest?: number;
  emiTotalPayable?: number;
  status: 'active_escrow' | 'completed';
  escrowStatus: 'held_by_usebuddy' | 'released_to_owner';
  startDate: string;
  endDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  returnedAt?: unknown;
}

export type TicketIssueType =
  | 'Payment/Escrow'
  | 'Item Condition'
  | 'Tutor/Service Delay'
  | 'Account Help';

export type TicketStatus = 'Open' | 'In Review' | 'Resolved';

export type HelpDeskTab = 'chat' | 'ticket' | 'my_tickets' | 'faqs';

export interface SupportTicket {
  id: string;
  ticketCode: string;
  userId: string;
  name: string;
  contactInfo: string;
  rentalId: string;
  issueType: TicketIssueType;
  message: string;
  status: TicketStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CategoryMeta {
  name: ItemCategory;
  swatchClass: string;
  activeBgClass: string;
  activeTextClass: string;
  borderClass: string;
  helperExample: string;
}

export const ITEM_CATEGORIES: CategoryMeta[] = [
  {
    name: 'Cameras & Audio',
    swatchClass: 'bg-rose-600',
    activeBgClass: 'bg-rose-600 text-white border-rose-700',
    activeTextClass: 'text-rose-700',
    borderClass: 'border-rose-300',
    helperExample: 'DSLR cameras, lenses, mics, tripods',
  },
  {
    name: 'Laptops & Electronics',
    swatchClass: 'bg-indigo-600',
    activeBgClass: 'bg-indigo-600 text-white border-indigo-700',
    activeTextClass: 'text-indigo-700',
    borderClass: 'border-indigo-300',
    helperExample: 'Laptops, TVs, projectors, gaming consoles',
  },
  {
    name: 'Furniture & Beds',
    swatchClass: 'bg-amber-500',
    activeBgClass: 'bg-amber-500 text-slate-950 border-amber-600',
    activeTextClass: 'text-amber-700',
    borderClass: 'border-amber-300',
    helperExample: 'Beds, mattresses, study tables, sofas',
  },
  {
    name: 'Tools & Equipment',
    swatchClass: 'bg-orange-600',
    activeBgClass: 'bg-orange-600 text-white border-orange-700',
    activeTextClass: 'text-orange-700',
    borderClass: 'border-orange-300',
    helperExample: 'Power drills, ladders, gardening & workshop gear',
  },
  {
    name: 'Teachers & Tutors',
    swatchClass: 'bg-emerald-600',
    activeBgClass: 'bg-emerald-600 text-white border-emerald-700',
    activeTextClass: 'text-emerald-700',
    borderClass: 'border-emerald-300',
    helperExample: 'Home tutors, music teachers, coding/language instructors',
  },
  {
    name: 'Home & Lifestyle',
    swatchClass: 'bg-teal-600',
    activeBgClass: 'bg-teal-600 text-white border-teal-700',
    activeTextClass: 'text-teal-700',
    borderClass: 'border-teal-300',
    helperExample: 'Appliances, party gear, fitness equipment',
  },
];

export const ITEM_CONDITIONS: ItemCondition[] = [
  'Like New',
  'Well Maintained',
  'Industrial Grade',
  'Verified Instructor',
];

export const INDIAN_CITY_AREAS = [
  'Jaipur · Malviya Nagar',
  'Mumbai · Bandra West',
  'Bengaluru · Indiranagar',
  'Delhi NCR · Gurugram DLF Phase 3',
  'Pune · Koregaon Park',
  'Hyderabad · Madhapur',
  'Chennai · Adyar',
  'Ahmedabad · Navrangpura',
  'Chandigarh · Sector 17',
  'Kolkata · Salt Lake',
];

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function getAllowedDailyRange(originalPrice: number): { min: number; max: number } {
  if (!Number.isFinite(originalPrice) || originalPrice <= 0) {
    return { min: 0, max: 0 };
  }
  return {
    min: Math.ceil(originalPrice * 0.10),
    max: Math.floor(originalPrice * 0.15),
  };
}

export function validateListingRate(
  category: ItemCategory,
  baseValue: number,
  dailyRate: number
): {
  valid: boolean;
  percent: number;
  min: number;
  max: number;
  message: string;
} {
  if (category === 'Teachers & Tutors') {
    if (!Number.isFinite(baseValue) || baseValue < 200) {
      return {
        valid: false,
        percent: 0,
        min: 200,
        max: 50000,
        message: 'Base rate reference must be at least ₹200.',
      };
    }
    if (!Number.isFinite(dailyRate) || dailyRate < 200 || dailyRate > 50000) {
      return {
        valid: false,
        percent: 0,
        min: 200,
        max: 50000,
        message: 'Tutor daily / session rate must be between ₹200 and ₹50,000.',
      };
    }
    return {
      valid: true,
      percent: 0,
      min: 200,
      max: 50000,
      message: `Flexible rate accepted for Teachers & Tutors: ${formatINR(dailyRate)} per day / session.`,
    };
  }

  if (!Number.isFinite(baseValue) || baseValue < 500) {
    return {
      valid: false,
      percent: 0,
      min: 0,
      max: 0,
      message: 'Item Value / Base Rate must be at least ₹500 for physical items.',
    };
  }

  const { min, max } = getAllowedDailyRange(baseValue);
  const percent = baseValue > 0 ? (dailyRate / baseValue) * 100 : 0;

  if (!Number.isFinite(dailyRate) || dailyRate <= 0) {
    return {
      valid: false,
      percent: 0,
      min,
      max,
      message: `Enter a daily rate between ${formatINR(min)} and ${formatINR(max)} (10%–15%).`,
    };
  }

  if (dailyRate < baseValue * 0.10 || dailyRate > baseValue * 0.15) {
    return {
      valid: false,
      percent,
      min,
      max,
      message: `Daily rate must be 10%–15% of Item Value (${formatINR(min)} to ${formatINR(max)}/day). Currently ${percent.toFixed(1)}%.`,
    };
  }

  return {
    valid: true,
    percent,
    min,
    max,
    message: `Valid rate: ${percent.toFixed(1)}% of Item Value per day.`,
  };
}

export function calculateEscrowBreakdown(dailyRate: number, days: number) {
  const safeDays = Math.max(1, Math.min(90, Math.round(days)));
  const totalAmount = Math.round(dailyRate * safeDays);
  const commissionAmount = Math.round(totalAmount * 0.10);
  const ownerPayoutAmount = totalAmount - commissionAmount;
  return {
    days: safeDays,
    dailyRate,
    totalAmount,
    commissionAmount,
    ownerPayoutAmount,
  };
}

export const EMI_ELIGIBLE_MIN_DAYS = 7;
export const EMI_ELIGIBLE_MIN_AMOUNT = 3000;
export const EMI_TENURES: EmiTenureMonths[] = [3, 6, 9, 12];
export const EMI_STANDARD_ANNUAL_RATE = 14;

export const EMI_BANKS: { name: EmiBankName; note: string }[] = [
  { name: 'HDFC Bank', note: 'Credit & Debit Card EMI' },
  { name: 'ICICI Bank', note: 'Credit & Cardless EMI' },
  { name: 'SBI Card', note: 'Credit Card FlexiPay' },
  { name: 'Axis Bank', note: 'Credit Card Easy EMI' },
  { name: 'Bajaj Finserv EMI Card', note: 'No Cost Network Card' },
];

export function isEmiEligibleBooking(days: number, totalAmount: number): boolean {
  return days >= EMI_ELIGIBLE_MIN_DAYS || totalAmount >= EMI_ELIGIBLE_MIN_AMOUNT;
}

export function calculateEmiPlan(
  principal: number,
  months: EmiTenureMonths
): EmiPlanCalculation {
  const safePrincipal = Math.max(0, Math.round(principal));
  const isNoCost = months === 3 || months === 6;

  if (isNoCost) {
    return {
      months,
      isNoCost: true,
      annualInterestRate: 0,
      monthlyInstallment: Math.round(safePrincipal / months),
      totalInterest: 0,
      totalPayable: safePrincipal,
    };
  }

  const annualInterestRate = EMI_STANDARD_ANNUAL_RATE;
  const monthlyRate = annualInterestRate / (12 * 100);
  const factor = Math.pow(1 + monthlyRate, months);
  const rawEmi =
    safePrincipal > 0
      ? (safePrincipal * monthlyRate * factor) / (factor - 1)
      : 0;
  const monthlyInstallment = Math.round(rawEmi);
  const totalPayable = monthlyInstallment * months;
  const totalInterest = Math.max(0, totalPayable - safePrincipal);

  return {
    months,
    isNoCost: false,
    annualInterestRate,
    monthlyInstallment,
    totalInterest,
    totalPayable,
  };
}

export function getCardEmiSummary(listing: MarketplaceListing): {
  referenceDays: number;
  referenceTotal: number;
  startingMonthly: number;
} | null {
  let referenceDays = 7;
  if (listing.dailyRate * 7 >= EMI_ELIGIBLE_MIN_AMOUNT) {
    referenceDays = 7;
  } else if (
    listing.category === 'Teachers & Tutors' &&
    listing.dailyRate * 12 >= EMI_ELIGIBLE_MIN_AMOUNT
  ) {
    referenceDays = 12;
  } else if (listing.dailyRate * 10 >= EMI_ELIGIBLE_MIN_AMOUNT) {
    referenceDays = 10;
  } else if (listing.dailyRate * 30 >= EMI_ELIGIBLE_MIN_AMOUNT) {
    referenceDays = 30;
  } else {
    return null;
  }

  const referenceTotal = Math.round(listing.dailyRate * referenceDays);
  const plan12 = calculateEmiPlan(referenceTotal, 12);
  return {
    referenceDays,
    referenceTotal,
    startingMonthly: plan12.monthlyInstallment,
  };
}

export const MAJOR_DELIVERY_CITIES = [
  'Jaipur',
  'Delhi',
  'Mumbai',
  'Bengaluru',
  'Pune',
  'Hyderabad',
  'Ahmedabad',
  'Chennai',
  'Kolkata',
  'Chandigarh',
] as const;

export const FEATURED_SAMPLE_PRIORITY: Record<string, number> = {
  sample_001_sony_a7r4: 1,
  sample_019_macbook_pro_14: 2,
  sample_037_king_teak_bed: 3,
  sample_024_samsung_55_tv: 4,
  sample_069_math_science_jaipur: 5,
  sample_053_bosch_rotary_drill: 6,
  sample_038_queen_sheesham_bed: 7,
  sample_008_dji_mini4_pro: 8,
  sample_085_quechua_camping_tent: 9,
  sample_054_bosch_gsb_drill: 10,
  sample_070_class10_board_tutor: 11,
  sample_012_rode_nt1_mic: 12,
};

export function getListingRating(id: string): {
  rating: number;
  reviewCount: number;
} {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) % 10000;
  }
  const ratingSteps = [4.9, 4.8, 4.8, 4.7, 4.6, 4.9, 4.7, 4.5, 4.8, 4.6];
  const rating = ratingSteps[hash % ratingSteps.length];
  const reviewCount = 42 + (hash % 280);
  return { rating, reviewCount };
}

export function formatCityLocality(cityField: string): string {
  const parts = cityField.split('·').map((p) => p.trim());
  if (parts.length >= 2) {
    return `${parts[1]}, ${parts[0]}`;
  }
  return cityField;
}

export const CATEGORY_FALLBACK_IMAGES: Record<ItemCategory, string> = {
  'Cameras & Audio': '/src/assets/images/sony_a7iii_angled_1795896893974.jpg',
  'Laptops & Electronics': '/src/assets/images/macbook_pro_sideangle_1795896894139.jpg',
  'Furniture & Beds': '/src/assets/images/sheesham_king_bed_1795896895167.jpg',
  'Tools & Equipment': '/src/assets/images/bosch_drill_highangle_1795896896197.jpg',
  'Teachers & Tutors': '/src/assets/images/math_tutor_candid_1795896895835.jpg',
  'Home & Lifestyle': '/src/assets/images/camping_tent_outdoor_1795897408795.jpg',
};

export const LEGACY_SVG_IMAGE_MAP: Record<string, string> = {
  'svg:drone': '/src/assets/images/dji_drone_kit_1795897407085.jpg',
  'svg:mic': '/src/assets/images/studio_mic_audio_1795897407681.jpg',
  'svg:light': '/src/assets/images/item_dslr_camera_1795895742093.jpg',
  'svg:projector': '/src/assets/images/gaming_ps5_projector_1795897408037.jpg',
  'svg:ps5': '/src/assets/images/gaming_ps5_projector_1795897408037.jpg',
  'svg:router': '/src/assets/images/macbook_pro_sideangle_1795896894139.jpg',
  'svg:chair': '/src/assets/images/ergonomic_chair_desk_1795897409206.jpg',
  'svg:desk': '/src/assets/images/ergonomic_chair_desk_1795897409206.jpg',
  'svg:welder': '/src/assets/images/hero_industrial_workshop_1795894835817.jpg',
  'svg:compressor': '/src/assets/images/tool_demolition_breaker_1795894836721.jpg',
  'svg:guitar': '/src/assets/images/guitar_party_speaker_1795897409713.jpg',
  'svg:tent': '/src/assets/images/camping_tent_outdoor_1795897408795.jpg',
  'svg:speaker': '/src/assets/images/guitar_party_speaker_1795897409713.jpg',
  'svg:treadmill': '/src/assets/images/item_home_lifestyle_1795895743440.jpg',
};
