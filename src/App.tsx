import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { CheckCircle2, X } from 'lucide-react';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './firebase';
import { SAMPLE_LISTINGS } from './data/sampleListings';
import {
  ActiveView,
  EmiBankName,
  EmiTenureMonths,
  HelpDeskTab,
  ItemCategory,
  ListingContact,
  MarketplaceListing,
  PaymentMethodType,
  RentalRecord,
  SupportTicket,
  TicketIssueType,
  calculateEscrowBreakdown,
  formatINR,
  validateListingRate,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { MarketplaceView } from './components/MarketplaceView';
import { ListItemView } from './components/ListItemView';
import { EscrowView } from './components/EscrowView';
import { BookingModal, BookingModalPreset } from './components/BookingModal';
import { EmiPlansModal } from './components/EmiPlansModal';
import { Footer } from './components/Footer';
import { ExitConfirmModal } from './components/ExitConfirmModal';
import { SessionEndedScreen } from './components/SessionEndedScreen';
import { HelpDeskWidget } from './components/HelpDeskWidget';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function getTimestampMillis(ts: unknown): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function UseBuddyApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [activeView, setActiveView] = useState<ActiveView>('marketplace');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ItemCategory | 'All'>('All');
  const [selectedCity, setSelectedCity] = useState<string>('All');
  const [firestoreListings, setFirestoreListings] = useState<MarketplaceListing[]>([]);
  const [loadingListings, setLoadingListings] = useState(true);
  const [cachedContacts, setCachedContacts] = useState<Record<string, ListingContact>>({});

  const [renterRentals, setRenterRentals] = useState<RentalRecord[]>([]);
  const [ownerRentals, setOwnerRentals] = useState<RentalRecord[]>([]);
  const [loadingRentals, setLoadingRentals] = useState(false);

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [helpDeskOpen, setHelpDeskOpen] = useState(false);
  const [helpDeskTab, setHelpDeskTab] = useState<HelpDeskTab>('chat');

  const [bookingListing, setBookingListing] = useState<MarketplaceListing | null>(null);
  const [bookingPreset, setBookingPreset] = useState<BookingModalPreset | null>(null);
  const [emiModalState, setEmiModalState] = useState<{
    listing: MarketplaceListing;
    amount: number;
    days: number;
    isPreviewOnly: boolean;
    selectedBank?: EmiBankName;
    selectedTenure?: EmiTenureMonths;
    onSelectPlan?: (bank: EmiBankName, tenure: EmiTenureMonths) => void;
  } | null>(null);
  const [exitModalOpen, setExitModalOpen] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const seedingRef = useRef(false);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Boot connection check & auth listener
  useEffect(() => {
    testConnection();

    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);

      if (currentUser && currentUser.emailVerified) {
        const userRef = doc(db, 'users', currentUser.uid);
        try {
          const existingSnap = await getDoc(userRef);
          if (!existingSnap.exists()) {
            await setDoc(userRef, {
              uid: currentUser.uid,
              displayName: (currentUser.displayName || 'UseBuddy User').slice(0, 80),
              email: (currentUser.email || '').slice(0, 120),
              photoURL: (currentUser.photoURL || '').slice(0, 500),
              city: 'Jaipur · Malviya Nagar',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(
              userRef,
              {
                displayName: (currentUser.displayName || 'UseBuddy User').slice(0, 80),
                email: (currentUser.email || '').slice(0, 120),
                photoURL: (currentUser.photoURL || '').slice(0, 500),
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            );
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${currentUser.uid}`);
        }

        // Seed or sync the 100-item catalog
        if (!seedingRef.current) {
          seedingRef.current = true;
          try {
            const existingSnap = await getDocs(
              query(collection(db, 'listings'), where('isActive', '==', true), limit(120))
            );
            const sampleById = new Map(SAMPLE_LISTINGS.map((b) => [b.listing.id, b.listing]));

            if (existingSnap.size < 20) {
              const existingIds = new Set(existingSnap.docs.map((d) => d.id));
              const missingBundles = SAMPLE_LISTINGS.filter(
                (bundle) => !existingIds.has(bundle.listing.id)
              );

              const CHUNK_SIZE = 25; // 25 listings + 25 contact docs = 50 ops per batch
              for (let i = 0; i < missingBundles.length; i += CHUNK_SIZE) {
                const chunk = missingBundles.slice(i, i + CHUNK_SIZE);
                const batch = writeBatch(db);
                for (const bundle of chunk) {
                  const listingRef = doc(db, 'listings', bundle.listing.id);
                  const contactRef = doc(db, 'listings', bundle.listing.id, 'private', 'contact');
                  batch.set(listingRef, {
                    ...bundle.listing,
                    ownerId: currentUser.uid,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                  });
                  batch.set(contactRef, {
                    ...bundle.contact,
                    ownerId: currentUser.uid,
                    updatedAt: serverTimestamp(),
                  });
                }
                await batch.commit();
              }
            } else {
              // Sync any owned sample listings whose multi-angle imageKey or rates were updated
              const docsToSync = existingSnap.docs.filter((d) => {
                const data = d.data() as MarketplaceListing;
                const fresh = sampleById.get(d.id);
                if (!fresh || !data.isSample || data.ownerId !== currentUser.uid) {
                  return false;
                }
                return (
                  data.imageKey !== fresh.imageKey ||
                  data.dailyRate !== fresh.dailyRate ||
                  data.originalPrice !== fresh.originalPrice ||
                  data.title !== fresh.title
                );
              });

              const UPDATE_CHUNK = 40;
              for (let i = 0; i < docsToSync.length; i += UPDATE_CHUNK) {
                const chunk = docsToSync.slice(i, i + UPDATE_CHUNK);
                const batch = writeBatch(db);
                for (const d of chunk) {
                  const fresh = sampleById.get(d.id);
                  if (!fresh) continue;
                  batch.update(d.ref, {
                    title: fresh.title,
                    brand: fresh.brand,
                    category: fresh.category,
                    description: fresh.description,
                    specs: fresh.specs,
                    condition: fresh.condition,
                    city: fresh.city,
                    originalPrice: fresh.originalPrice,
                    dailyRate: fresh.dailyRate,
                    rateUnit: fresh.rateUnit,
                    imageKey: fresh.imageKey,
                    updatedAt: serverTimestamp(),
                  });
                }
                await batch.commit();
              }
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, 'listings');
          } finally {
            seedingRef.current = false;
          }
        }
      }
    });

    return () => unsub();
  }, []);

  // Live subscription to public marketplace listings
  useEffect(() => {
    const listingsQuery = query(collection(db, 'listings'), where('isActive', '==', true));
    const unsub = onSnapshot(
      listingsQuery,
      (snapshot) => {
        const list: MarketplaceListing[] = snapshot.docs.map(
          (d) => d.data() as MarketplaceListing
        );
        list.sort((a, b) => {
          if (a.isSample !== b.isSample) return a.isSample ? 1 : -1;
          return getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt);
        });
        setFirestoreListings(list);
        setLoadingListings(false);
      },
      (error) => {
        setLoadingListings(false);
        handleFirestoreError(error, OperationType.LIST, 'listings');
      }
    );

    return () => unsub();
  }, []);

  // Live subscription to user's rentals (strictly gated on authReady && user)
  useEffect(() => {
    if (!authReady || !user) {
      setRenterRentals([]);
      setOwnerRentals([]);
      setLoadingRentals(false);
      return;
    }

    setLoadingRentals(true);

    const renterQuery = query(
      collection(db, 'rentals'),
      where('renterId', '==', user.uid)
    );
    const ownerQuery = query(
      collection(db, 'rentals'),
      where('ownerId', '==', user.uid)
    );

    const unsubRenter = onSnapshot(
      renterQuery,
      (snap) => {
        setRenterRentals(snap.docs.map((d) => d.data() as RentalRecord));
        setLoadingRentals(false);
      },
      (error) => {
        setLoadingRentals(false);
        handleFirestoreError(error, OperationType.LIST, 'rentals');
      }
    );

    const unsubOwner = onSnapshot(
      ownerQuery,
      (snap) => {
        setOwnerRentals(snap.docs.map((d) => d.data() as RentalRecord));
        setLoadingRentals(false);
      },
      (error) => {
        setLoadingRentals(false);
        handleFirestoreError(error, OperationType.LIST, 'rentals');
      }
    );

    return () => {
      unsubRenter();
      unsubOwner();
    };
  }, [authReady, user]);

  // Live subscription to user's Help Desk support tickets
  useEffect(() => {
    if (!authReady || !user) {
      setTickets([]);
      setLoadingTickets(false);
      return;
    }

    setLoadingTickets(true);
    const ticketsQuery = query(
      collection(db, 'supportTickets'),
      where('userId', '==', user.uid)
    );

    const unsub = onSnapshot(
      ticketsQuery,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as SupportTicket);
        list.sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
        setTickets(list);
        setLoadingTickets(false);
      },
      (error) => {
        setLoadingTickets(false);
        handleFirestoreError(error, OperationType.LIST, 'supportTickets');
      }
    );

    return () => unsub();
  }, [authReady, user]);

  const displayedListings: MarketplaceListing[] = useMemo(() => {
    const sampleById = new Map(SAMPLE_LISTINGS.map((b) => [b.listing.id, b.listing]));
    const normalizedFirestore = firestoreListings.map((item) => {
      if (!item.isSample) return item;
      const fresh = sampleById.get(item.id);
      if (!fresh) return item;
      return {
        ...item,
        title: fresh.title,
        brand: fresh.brand,
        category: fresh.category,
        specs: fresh.specs,
        description: fresh.description,
        condition: fresh.condition,
        city: fresh.city,
        imageKey: fresh.imageKey,
        ...(user && item.ownerId === user.uid
          ? {
              originalPrice: fresh.originalPrice,
              dailyRate: fresh.dailyRate,
              rateUnit: fresh.rateUnit,
            }
          : {}),
      };
    });

    if (normalizedFirestore.length >= 20) {
      return normalizedFirestore;
    }
    const existingIds = new Set(normalizedFirestore.map((item) => item.id));
    const missingSamples = SAMPLE_LISTINGS.map((b) => b.listing).filter(
      (item) => !existingIds.has(item.id)
    );
    return [...normalizedFirestore, ...missingSamples];
  }, [firestoreListings, user]);

  const allRentals: RentalRecord[] = useMemo(() => {
    const byId = new Map<string, RentalRecord>();
    for (const r of renterRentals) byId.set(r.id, r);
    for (const r of ownerRentals) byId.set(r.id, r);
    return Array.from(byId.values()).sort(
      (a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt)
    );
  }, [renterRentals, ownerRentals]);

  const activeEscrowCount = useMemo(
    () => allRentals.filter((r) => r.status === 'active_escrow').length,
    [allRentals]
  );

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
      showToast('Signed in with Google.');
    } catch (err) {
      console.error('Google sign-in error:', err);
      showToast('Google Sign-In was cancelled or blocked.');
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    showToast('Signed out of UseBuddy.');
  };

  const handleCreateListing = async (
    input: Omit<
      MarketplaceListing,
      'id' | 'ownerId' | 'ownerName' | 'availability' | 'isSample' | 'isActive' | 'createdAt' | 'updatedAt'
    >,
    contactInput: {
      ownerPhone: string;
      fullAddress: string;
    }
  ) => {
    if (!user) throw new Error('Please sign in with Google first.');

    const rateCheck = validateListingRate(input.category, input.originalPrice, input.dailyRate);
    if (!rateCheck.valid) {
      throw new Error(rateCheck.message);
    }

    const listingId = makeSafeId('item');
    const listingPath = `listings/${listingId}`;
    const listingPayload: MarketplaceListing = {
      id: listingId,
      title: input.title.slice(0, 110),
      brand: input.brand.slice(0, 60),
      category: input.category,
      description: input.description.slice(0, 600),
      specs: input.specs.slice(0, 160),
      condition: input.condition,
      city: input.city.slice(0, 80),
      originalPrice: Math.round(input.originalPrice),
      dailyRate: Math.round(input.dailyRate),
      rateUnit: input.rateUnit,
      imageKey: input.imageKey.slice(0, 200),
      ownerId: user.uid,
      ownerName: (user.displayName || 'Verified Member').slice(0, 80),
      availability: 'available',
      isSample: false,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const contactPayload: ListingContact = {
      listingId,
      ownerId: user.uid,
      ownerPhone: contactInput.ownerPhone.slice(0, 25),
      fullAddress: contactInput.fullAddress.slice(0, 260),
      updatedAt: serverTimestamp(),
    };

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'listings', listingId), listingPayload);
      batch.set(doc(db, 'listings', listingId, 'private', 'contact'), contactPayload);
      await batch.commit();

      setCachedContacts((prev) => ({
        ...prev,
        [listingId]: contactPayload,
      }));
      setActiveView('marketplace');
      showToast(
        `Published "${listingPayload.title}" at ${formatINR(listingPayload.dailyRate)}/${listingPayload.rateUnit}.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, listingPath);
    }
  };

  const handleDeleteListing = async (listing: MarketplaceListing) => {
    if (!user) return;
    const listingPath = `listings/${listing.id}`;
    try {
      await deleteDoc(doc(db, 'listings', listing.id));
      showToast(`Removed "${listing.title}" from UseBuddy.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, listingPath);
    }
  };

  const handleConfirmBooking = async ({
    listing,
    ownerPhone,
    fullAddress,
    days,
    startDate,
    endDate,
    paymentMethod,
    emiBank,
    emiTenureMonths,
    emiMonthlyAmount,
    emiTotalInterest,
    emiTotalPayable,
  }: {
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
  }) => {
    if (!user) throw new Error('Please sign in with Google to continue.');

    const listingRef = doc(db, 'listings', listing.id);
    const contactRef = doc(db, 'listings', listing.id, 'private', 'contact');
    let resolvedOwnerId = listing.ownerId;
    let resolvedOwnerName = listing.ownerName;

    try {
      const existingSnap = await getDoc(listingRef);
      if (!existingSnap.exists()) {
        resolvedOwnerId = user.uid;
        const seedBatch = writeBatch(db);
        seedBatch.set(listingRef, {
          ...listing,
          ownerId: user.uid,
          availability: 'available',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        seedBatch.set(contactRef, {
          listingId: listing.id,
          ownerId: user.uid,
          ownerPhone: ownerPhone.slice(0, 25),
          fullAddress: fullAddress.slice(0, 260),
          updatedAt: serverTimestamp(),
        });
        await seedBatch.commit();
      } else {
        const data = existingSnap.data() as MarketplaceListing;
        resolvedOwnerId = data.ownerId;
        resolvedOwnerName = data.ownerName;
        if (data.availability === 'rented') {
          throw new Error('This item is currently booked.');
        }
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes('currently booked')) {
        throw err;
      }
      handleFirestoreError(err, OperationType.WRITE, `listings/${listing.id}`);
    }

    const breakdown = calculateEscrowBreakdown(listing.dailyRate, days);
    const rentalId = makeSafeId('rental');

    const rentalPayload: RentalRecord = {
      id: rentalId,
      listingId: listing.id,
      itemTitle: listing.title.slice(0, 110),
      itemCategory: listing.category,
      itemImageKey: listing.imageKey.slice(0, 200),
      ownerId: resolvedOwnerId,
      ownerName: resolvedOwnerName.slice(0, 80),
      ownerPhone: ownerPhone.slice(0, 25),
      city: listing.city.slice(0, 80),
      fullAddress: fullAddress.slice(0, 260),
      renterId: user.uid,
      renterName: (user.displayName || 'UseBuddy Renter').slice(0, 80),
      days: breakdown.days,
      dailyRate: listing.dailyRate,
      rateUnit: listing.rateUnit,
      totalAmount: breakdown.totalAmount,
      commissionAmount: breakdown.commissionAmount,
      ownerPayoutAmount: breakdown.ownerPayoutAmount,
      paymentMode: 'SIMULATED_ESCROW',
      paymentMethod,
      ...(paymentMethod === 'EASY_EMI' && emiBank && emiTenureMonths && emiMonthlyAmount !== undefined
        ? {
            emiBank,
            emiTenureMonths,
            emiMonthlyAmount,
            emiTotalInterest: emiTotalInterest ?? 0,
            emiTotalPayable: emiTotalPayable ?? breakdown.totalAmount,
          }
        : {}),
      status: 'active_escrow',
      escrowStatus: 'held_by_usebuddy',
      startDate,
      endDate,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'rentals', rentalId), rentalPayload);
      batch.update(listingRef, {
        availability: 'rented',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      setBookingListing(null);
      setBookingPreset(null);
      setActiveView('escrow');
      if (paymentMethod === 'EASY_EMI' && emiBank && emiTenureMonths && emiMonthlyAmount) {
        showToast(
          `Simulated Easy EMI booking confirmed (${emiBank} · ${emiTenureMonths}m at ${formatINR(emiMonthlyAmount)}/mo): ${formatINR(breakdown.ownerPayoutAmount)} held in escrow.`
        );
      } else {
        showToast(
          `Simulated booking confirmed: ${formatINR(breakdown.totalAmount)} paid to UseBuddy (${formatINR(breakdown.ownerPayoutAmount)} held in escrow).`
        );
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `rentals/${rentalId}`);
    }
  };

  const handleConfirmReturn = async (rental: RentalRecord) => {
    if (!user) return;
    const rentalRef = doc(db, 'rentals', rental.id);
    const listingRef = doc(db, 'listings', rental.listingId);

    try {
      const batch = writeBatch(db);
      batch.update(rentalRef, {
        status: 'completed',
        escrowStatus: 'released_to_owner',
        returnedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(listingRef, {
        availability: 'available',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      showToast(
        `Confirmed — ${formatINR(rental.ownerPayoutAmount)} (90%) released to ${rental.ownerName} (Simulated).`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `rentals/${rental.id}`);
    }
  };

  const handleSubmitTicket = async (input: {
    name: string;
    contactInfo: string;
    rentalId: string;
    issueType: TicketIssueType;
    message: string;
  }): Promise<SupportTicket> => {
    if (!user) throw new Error('Please sign in with Google to submit a support ticket.');

    const ticketId = makeSafeId('ticket');
    const codeDigits = Math.floor(1000 + Math.random() * 9000);
    const ticketCode = `#UB-${codeDigits}`;
    const payload: SupportTicket = {
      id: ticketId,
      ticketCode,
      userId: user.uid,
      name: input.name.slice(0, 80),
      contactInfo: input.contactInfo.slice(0, 120),
      rentalId: input.rentalId.slice(0, 128),
      issueType: input.issueType,
      message: input.message.slice(0, 1000),
      status: 'Open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'supportTickets', ticketId), payload);
      showToast(`Support ticket ${ticketCode} submitted.`);
      return payload;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `supportTickets/${ticketId}`);
    }
  };

  const openHelpDesk = (tab: HelpDeskTab = 'chat') => {
    setHelpDeskTab(tab);
    setHelpDeskOpen(true);
  };

  if (sessionEnded) {
    return (
      <SessionEndedScreen
        onReturn={() => {
          setSessionEnded(false);
          setActiveView('marketplace');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F1F3F6] text-slate-900">
      <Header
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        user={user}
        authLoading={!authReady}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onRequestExit={() => setExitModalOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        selectedCity={selectedCity}
        onSelectCity={setSelectedCity}
        activeEscrowCount={activeEscrowCount}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 right-5 z-40 max-w-md bg-slate-900 text-white border border-slate-700 rounded-xl px-4 py-3 shadow-lg flex items-center gap-3"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="text-xs sm:text-sm font-medium leading-snug">{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss message"
            className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="flex-1">
        {activeView === 'marketplace' && (
          <MarketplaceView
            listings={displayedListings}
            loadingListings={loadingListings}
            user={user}
            activeEscrowCount={activeEscrowCount}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            selectedCity={selectedCity}
            onSelectCity={setSelectedCity}
            onSelectRent={(item) => {
              setBookingPreset(null);
              setBookingListing(item);
            }}
            onOpenEmiPlans={(listing, referenceDays, referenceAmount) =>
              setEmiModalState({
                listing,
                days: referenceDays,
                amount: referenceAmount,
                isPreviewOnly: false,
              })
            }
            onDeleteListing={handleDeleteListing}
            onNavigate={(view) => {
              setActiveView(view);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenHelpDesk={openHelpDesk}
          />
        )}

        {activeView === 'upload' && (
          <ListItemView
            user={user}
            onSignIn={handleSignIn}
            onCreateListing={handleCreateListing}
            onCancel={() => setActiveView('marketplace')}
          />
        )}

        {activeView === 'escrow' && (
          <EscrowView
            rentals={allRentals}
            loadingRentals={loadingRentals}
            user={user}
            onSignIn={handleSignIn}
            onConfirmReturn={handleConfirmReturn}
            onNavigate={(view) => {
              setActiveView(view);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
      </div>

      <Footer
        onNavigate={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenHelpDesk={openHelpDesk}
        onRequestExit={() => setExitModalOpen(true)}
      />

      <HelpDeskWidget
        open={helpDeskOpen}
        activeTab={helpDeskTab}
        onOpen={openHelpDesk}
        onClose={() => setHelpDeskOpen(false)}
        onTabChange={setHelpDeskTab}
        user={user}
        rentals={allRentals}
        tickets={tickets}
        loadingTickets={loadingTickets}
        onSignIn={handleSignIn}
        onSubmitTicket={handleSubmitTicket}
      />

      <BookingModal
        listing={bookingListing}
        user={user}
        cachedContacts={cachedContacts}
        initialPreset={bookingPreset}
        onClose={() => {
          setBookingListing(null);
          setBookingPreset(null);
        }}
        onSignIn={handleSignIn}
        onOpenEmiPlans={(params) => setEmiModalState(params)}
        onConfirmBooking={handleConfirmBooking}
      />

      <EmiPlansModal
        open={Boolean(emiModalState)}
        listing={emiModalState?.listing ?? null}
        rentalAmount={emiModalState?.amount ?? 0}
        rentalDays={emiModalState?.days ?? 7}
        isPreviewOnly={emiModalState?.isPreviewOnly ?? false}
        selectedBank={emiModalState?.selectedBank}
        selectedTenure={emiModalState?.selectedTenure}
        onClose={() => setEmiModalState(null)}
        onSelectPlan={emiModalState?.onSelectPlan}
        onBookWithEmi={
          emiModalState && !emiModalState.onSelectPlan
            ? (bank, tenure) => {
                const chosenListing = emiModalState.listing;
                const chosenDays = emiModalState.days;
                setEmiModalState(null);
                setBookingPreset({
                  days: chosenDays,
                  paymentMethod: 'EASY_EMI',
                  bank,
                  tenure,
                });
                setBookingListing(chosenListing);
              }
            : undefined
        }
      />

      <ExitConfirmModal
        open={exitModalOpen}
        onCancel={() => setExitModalOpen(false)}
        onConfirm={() => {
          setExitModalOpen(false);
          setSessionEnded(true);
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <UseBuddyApp />
    </ErrorBoundary>
  );
}
