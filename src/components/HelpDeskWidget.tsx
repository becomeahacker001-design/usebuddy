import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Headset,
  HelpCircle,
  LogIn,
  MessageSquare,
  Send,
  Ticket,
  X,
} from 'lucide-react';
import {
  HelpDeskTab,
  RentalRecord,
  SupportTicket,
  TicketIssueType,
} from '../types';

interface HelpDeskWidgetProps {
  open: boolean;
  activeTab: HelpDeskTab;
  onOpen: (tab?: HelpDeskTab) => void;
  onClose: () => void;
  onTabChange: (tab: HelpDeskTab) => void;
  user: User | null;
  rentals: RentalRecord[];
  tickets: SupportTicket[];
  loadingTickets: boolean;
  onSignIn: () => Promise<void>;
  onSubmitTicket: (input: {
    name: string;
    contactInfo: string;
    rentalId: string;
    issueType: TicketIssueType;
    message: string;
  }) => Promise<SupportTicket>;
}

interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
}

const QUICK_PROMPTS = [
  'How do Easy EMI & No Cost EMI plans work?',
  'How does the 10% commission & 90% escrow work?',
  'Why is pricing 10%–15% for items?',
  'How do I book a tutor?',
  'How do I rent an item and get pickup address?',
];

const FAQ_ITEMS = [
  {
    q: 'How does pickup & condition verification work?',
    a: 'Once you book an item, the owner’s verified phone number and full pickup/service address appear in your booking summary and Active Rentals & Escrow receipt. Inspect the item at pickup (check accessories, battery, and function) and take quick timestamped photos before leaving.',
  },
  {
    q: 'How does UseBuddy handle damage protection?',
    a: 'UseBuddy protects both owners and renters by holding 90% of the rental amount in escrow until return is confirmed. If an item is returned damaged, either party can raise a Support Ticket (Item Condition) with the Rental ID before confirming return so our Jaipur support team can mediate.',
  },
  {
    q: 'What are the cancellation rules?',
    a: 'Cancellations requested more than 24 hours before the pickup or session date qualify for a full simulated escrow reversal. For last-minute cancellations or tutor schedule changes, coordinate directly via the owner’s phone number or open a Payment/Escrow ticket.',
  },
  {
    q: 'What is the escrow release timeline?',
    a: 'When you pay at booking, UseBuddy retains its 10% platform commission and holds 90% in escrow. As soon as the item is returned or the tutoring session finishes and you click "Confirm Return & Release 90% Payout" in Active Rentals & Escrow, the 90% owner payout is released immediately.',
  },
  {
    q: 'How do Teachers & Tutors rates differ from physical items?',
    a: 'Physical items (cameras, laptops, furniture, tools, lifestyle gear) must be priced between 10% and 15% of their Item Value / Base Rate per day. Teachers & Tutors can set flexible daily or per-session rates (₹200 to ₹50,000) without the 10%–15% cap.',
  },
  {
    q: 'When is Easy EMI & No Cost EMI available?',
    a: 'Easy EMI is available on longer-term rentals of 7+ days/sessions or bookings totaling ₹3,000 and above across HDFC Bank, ICICI Bank, SBI Card, Axis Bank, and Bajaj Finserv EMI Card. 3 & 6-month plans are No Cost EMI (0% interest), while 9 & 12-month plans carry 14% p.a. reducing interest (simulated demo).',
  },
];

function getInstantSupportReply(input: string): string {
  const q = input.toLowerCase();

  if (q.includes('emi') || q.includes('installment') || q.includes('no cost') || q.includes('bank')) {
    return 'Easy EMI is available on rentals of 7+ days/sessions or ₹3,000+ total across HDFC Bank, ICICI Bank, SBI Card, Axis Bank, and Bajaj Finserv EMI Card. 3 & 6 months are No Cost EMI (0% interest) and 9 & 12 months use 14% p.a. reducing interest. All EMI plans are simulated/demo, and UseBuddy still computes its 10% commission and 90% owner escrow payout on the rental total.';
  }

  if (q.includes('escrow') || q.includes('commission') || q.includes('90%') || q.includes('10%') && q.includes('payout')) {
    return 'UseBuddy Escrow keeps every rental safe: when you book, you pay 100% of the rental total (simulated demo payment) to UseBuddy. UseBuddy holds a 10% platform commission and keeps the remaining 90% in escrow. After the item is returned safely (or tutor session finishes), confirm return in Active Rentals & Escrow to release the 90% payout to the owner.';
  }

  if (q.includes('10%') || q.includes('15%') || q.includes('pricing') || q.includes('price') || q.includes('rate')) {
    return 'For physical items (Cameras & Audio, Laptops & Electronics, Furniture & Beds, Tools & Equipment, and Home & Lifestyle), UseBuddy enforces fair daily rental rates between 10% and 15% of the Item Value / Base Rate (₹). Teachers & Tutors have flexible daily or per-session rates from ₹200 to ₹50,000.';
  }

  if (q.includes('tutor') || q.includes('teacher') || q.includes('session') || q.includes('class')) {
    return 'To book a tutor: filter by "Teachers & Tutors" on Rent an Item, click "Book Session", select your start date and number of sessions/days, and review the tutor’s phone number and address. Your simulated payment enters UseBuddy escrow (10% commission / 90% payout) and releases after the sessions complete.';
  }

  if (q.includes('deposit') || q.includes('security')) {
    return 'UseBuddy does not collect extra cash security deposits on top of your rental payment in this demo. Instead, full rental funds are held in UseBuddy escrow and owners verify your Google account plus pickup details before handover.';
  }

  if (q.includes('rent') || q.includes('address') || q.includes('pickup') || q.includes('phone') || q.includes('contact')) {
    return 'Click "Rent Item" on any listing card to open the booking modal. Signed-in users immediately see the owner’s Phone / WhatsApp Number and Full Pickup or Service Address, which are also saved permanently inside your Active Rentals & Escrow receipt.';
  }

  if (q.includes('ticket') || q.includes('refund') || q.includes('damage') || q.includes('issue') || q.includes('help')) {
    return 'You can submit a formal support request anytime using the "Raise a Ticket" tab above. Include your Rental ID if applicable—you will receive a confirmation code like #UB-4092 and can track its Open / In Review / Resolved status in "My Tickets".';
  }

  return 'I can help with renting items, booking tutors, the 10%–15% daily pricing rule, security deposits, pickup addresses, and UseBuddy’s 10% commission / 90% escrow payout. Try asking one of those topics or switch to "Raise a Ticket" to reach our Jaipur support team (+91 141-402-8890).';
}

export const HelpDeskWidget: React.FC<HelpDeskWidgetProps> = ({
  open,
  activeTab,
  onOpen,
  onClose,
  onTabChange,
  user,
  rentals,
  tickets,
  loadingTickets,
  onSignIn,
  onSubmitTicket,
}) => {
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Welcome to UseBuddy Help Desk. Ask me about renting items, booking tutors, the 10%–15% daily pricing rule, security deposits, or how 90/10 escrow works.',
    },
  ]);
  const [chatInput, setChatInput] = useState('');

  // Raise Ticket Form State
  const [name, setName] = useState(user?.displayName || '');
  const [contactInfo, setContactInfo] = useState(user?.email || '');
  const [rentalId, setRentalId] = useState('');
  const [issueType, setIssueType] = useState<TicketIssueType>('Payment/Escrow');
  const [message, setMessage] = useState('');
  const [submittingTicket, setSubmittingTicket] = useState(false);
  const [ticketError, setTicketError] = useState<string | null>(null);
  const [createdTicket, setCreatedTicket] = useState<SupportTicket | null>(null);

  // FAQs accordion state
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const effectiveName = name || user?.displayName || '';
  const effectiveContact = contactInfo || user?.email || '';

  const issueTypes: TicketIssueType[] = [
    'Payment/Escrow',
    'Item Condition',
    'Tutor/Service Delay',
    'Account Help',
  ];

  const handleSendChat = (textToSend?: string) => {
    const query = (textToSend ?? chatInput).trim();
    if (!query) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      sender: 'user',
      text: query,
    };
    const replyMsg: ChatMessage = {
      id: `a_${Date.now() + 1}`,
      sender: 'assistant',
      text: getInstantSupportReply(query),
    };

    setChatMessages((prev) => [...prev, userMsg, replyMsg]);
    if (!textToSend) setChatInput('');
  };

  const handleTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTicketError(null);
    setCreatedTicket(null);

    if (!user) {
      await onSignIn();
      return;
    }

    if (effectiveName.trim().length < 1 || effectiveContact.trim().length < 5) {
      setTicketError('Please enter your Name and Phone or Email.');
      return;
    }

    if (message.trim().length < 10) {
      setTicketError('Please describe your issue in at least 10 characters.');
      return;
    }

    setSubmittingTicket(true);
    try {
      const saved = await onSubmitTicket({
        name: effectiveName.trim(),
        contactInfo: effectiveContact.trim(),
        rentalId: rentalId.trim(),
        issueType,
        message: message.trim(),
      });
      setCreatedTicket(saved);
      setMessage('');
      setRentalId('');
    } catch (err) {
      setTicketError(err instanceof Error ? err.message : 'Unable to submit support ticket.');
    } finally {
      setSubmittingTicket(false);
    }
  };

  const statusBadgeStyle = useMemo(
    () => ({
      Open: 'bg-amber-100 text-amber-900 border-amber-300',
      'In Review': 'bg-indigo-100 text-indigo-900 border-indigo-300',
      Resolved: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    }),
    []
  );

  return (
    <>
      {/* Floating Bottom-Right Help Desk Button */}
      {!open && (
        <button
          type="button"
          onClick={() => onOpen('chat')}
          aria-label="Open Help Desk"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-4 py-3 bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 rounded-xl shadow-lg transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
        >
          <Headset className="w-5 h-5 text-amber-400 shrink-0" />
          <span className="text-sm font-display font-semibold whitespace-nowrap">
            Help Desk
          </span>
        </button>
      )}

      {/* Help Desk Drawer / Modal */}
      {open && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:justify-end p-0 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="helpdesk-title"
        >
          <div className="bg-white border border-slate-200 sm:rounded-2xl rounded-t-2xl w-full sm:max-w-xl h-[88vh] sm:h-[640px] max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Header */}
            <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-2.5">
                <Headset className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <h2 id="helpdesk-title" className="text-base font-display font-bold leading-tight">
                    UseBuddy Help Desk &amp; Support Center
                  </h2>
                  <p className="text-[11px] text-slate-300">
                    Mon–Sat 9 AM–7 PM IST · +91 141-402-8890 · support@usebuddy.in
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Help Desk"
                className="text-slate-400 hover:text-white p-1.5 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="bg-slate-100 border-b border-slate-200 px-3 py-2 flex items-center gap-1.5 overflow-x-auto shrink-0">
              <button
                type="button"
                onClick={() => onTabChange('chat')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === 'chat'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5 text-amber-600" />
                <span>Quick AI Support Chat</span>
              </button>

              <button
                type="button"
                onClick={() => onTabChange('ticket')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === 'ticket'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Ticket className="w-3.5 h-3.5 text-orange-600" />
                <span>Raise a Ticket</span>
              </button>

              <button
                type="button"
                onClick={() => onTabChange('my_tickets')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === 'my_tickets'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>My Tickets ({tickets.length})</span>
              </button>

              <button
                type="button"
                onClick={() => onTabChange('faqs')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === 'faqs'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>FAQs &amp; Safety</span>
              </button>
            </div>

            {/* Tab Content Body */}
            <div className="flex-1 overflow-y-auto p-5">
              {/* TAB 1: Quick AI Support Chat */}
              {activeTab === 'chat' && (
                <div className="h-full flex flex-col justify-between gap-4">
                  <div className="space-y-3 overflow-y-auto pr-1">
                    {chatMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${
                          msg.sender === 'user' ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        <div
                          className={`max-w-[85%] rounded-xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed ${
                            msg.sender === 'user'
                              ? 'bg-slate-900 text-white'
                              : 'bg-slate-100 text-slate-800 border border-slate-200'
                          }`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-3 pt-2 border-t border-slate-200 shrink-0">
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => handleSendChat(prompt)}
                          className="text-[11px] font-medium px-2.5 py-1.5 bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-slate-900 border border-slate-200 rounded-lg transition-colors text-left cursor-pointer"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSendChat();
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Ask about escrow, pricing rules, deposits, tutors..."
                        aria-label="Ask UseBuddy support assistant"
                        className="flex-1 px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors shrink-0 cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        <span>Send</span>
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {/* TAB 2: Raise a Support Ticket */}
              {activeTab === 'ticket' && (
                <div className="space-y-4">
                  {!user && (
                    <div className="bg-slate-900 text-white rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-slate-200 leading-relaxed">
                        Sign in with Google to save support tickets permanently to Firebase and track their status.
                      </p>
                      <button
                        type="button"
                        onClick={onSignIn}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs rounded-lg shrink-0 cursor-pointer"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>Sign in with Google</span>
                      </button>
                    </div>
                  )}

                  {createdTicket && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2">
                      <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Ticket Submitted: {createdTicket.ticketCode}</span>
                      </div>
                      <p className="text-xs text-emerald-900 leading-relaxed">
                        Your issue ({createdTicket.issueType}) has been saved to UseBuddy Support with status <strong>Open</strong>.
                      </p>
                      <button
                        type="button"
                        onClick={() => onTabChange('my_tickets')}
                        className="text-xs font-semibold text-emerald-800 underline underline-offset-2 cursor-pointer"
                      >
                        View in My Tickets →
                      </button>
                    </div>
                  )}

                  <form onSubmit={handleTicketSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="ticket-name" className="block text-xs font-semibold text-slate-700 mb-1">
                          Your Name
                        </label>
                        <input
                          id="ticket-name"
                          type="text"
                          required
                          maxLength={80}
                          value={effectiveName}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Full Name"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </div>

                      <div>
                        <label htmlFor="ticket-contact" className="block text-xs font-semibold text-slate-700 mb-1">
                          Phone or Email
                        </label>
                        <input
                          id="ticket-contact"
                          type="text"
                          required
                          maxLength={120}
                          value={effectiveContact}
                          onChange={(e) => setContactInfo(e.target.value)}
                          placeholder="+91 98... or email"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="ticket-issue-type" className="block text-xs font-semibold text-slate-700 mb-1">
                          Issue Type
                        </label>
                        <select
                          id="ticket-issue-type"
                          value={issueType}
                          onChange={(e) => setIssueType(e.target.value as TicketIssueType)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                        >
                          {issueTypes.map((type) => (
                            <option key={type} value={type}>
                              {type}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="ticket-rental-id" className="block text-xs font-semibold text-slate-700 mb-1">
                          Rental ID (Optional)
                        </label>
                        <input
                          id="ticket-rental-id"
                          list="user-rental-ids"
                          maxLength={128}
                          value={rentalId}
                          onChange={(e) => setRentalId(e.target.value)}
                          placeholder="e.g. rental_179..."
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                        <datalist id="user-rental-ids">
                          {rentals.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.itemTitle}
                            </option>
                          ))}
                        </datalist>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="ticket-message" className="block text-xs font-semibold text-slate-700 mb-1">
                        Message
                      </label>
                      <textarea
                        id="ticket-message"
                        rows={4}
                        required
                        minLength={10}
                        maxLength={1000}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Describe the issue clearly (item condition, escrow payout, or tutor schedule)..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>

                    {ticketError && (
                      <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                        {ticketError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submittingTicket}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer"
                    >
                      <Ticket className="w-4 h-4" />
                      <span>
                        {submittingTicket
                          ? 'Submitting Ticket...'
                          : user
                          ? 'Submit Support Ticket'
                          : 'Sign in with Google & Submit Ticket'}
                      </span>
                    </button>
                  </form>
                </div>
              )}

              {/* TAB 3: My Tickets Tracker */}
              {activeTab === 'my_tickets' && (
                <div className="space-y-4">
                  {!user ? (
                    <div className="border border-slate-200 rounded-xl p-6 text-center space-y-3">
                      <p className="text-sm font-semibold text-slate-900">
                        Sign in with Google to view your tickets
                      </p>
                      <p className="text-xs text-slate-600">
                        Your submitted Help Desk tickets are private to your account.
                      </p>
                      <button
                        type="button"
                        onClick={onSignIn}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs rounded-lg cursor-pointer"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>Sign in with Google</span>
                      </button>
                    </div>
                  ) : loadingTickets ? (
                    <p className="text-sm text-slate-500 py-6 text-center">
                      Loading your support tickets...
                    </p>
                  ) : tickets.length === 0 ? (
                    <div className="border border-slate-200 rounded-xl p-6 text-center space-y-3">
                      <p className="text-sm font-semibold text-slate-900">
                        No support tickets submitted yet
                      </p>
                      <p className="text-xs text-slate-600">
                        Need help with an order, item condition, or escrow payout? Submit a ticket anytime.
                      </p>
                      <button
                        type="button"
                        onClick={() => onTabChange('ticket')}
                        className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs rounded-lg cursor-pointer"
                      >
                        Raise a Support Ticket
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {tickets.map((t) => (
                        <article
                          key={t.id}
                          className="border border-slate-200 rounded-xl p-4 space-y-2 bg-slate-50/60"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="font-mono text-xs font-bold text-slate-900">
                              {t.ticketCode}
                            </span>
                            <span
                              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded border ${
                                statusBadgeStyle[t.status]
                              }`}
                            >
                              {t.status}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-slate-800">
                            {t.issueType}
                            {t.rentalId ? ` · Rental: ${t.rentalId}` : ''}
                          </p>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {t.message}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Contact: {t.contactInfo}
                          </p>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: FAQs & Safety Guidelines */}
              {activeTab === 'faqs' && (
                <div className="space-y-3">
                  {FAQ_ITEMS.map((item, idx) => {
                    const isOpen = openFaqIndex === idx;
                    return (
                      <div
                        key={item.q}
                        className="border border-slate-200 rounded-xl overflow-hidden bg-white"
                      >
                        <button
                          type="button"
                          onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                          <span className="text-xs sm:text-sm font-semibold text-slate-900">
                            {item.q}
                          </span>
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                          )}
                        </button>
                        {isOpen && (
                          <div className="px-4 pb-4 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                            {item.a}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
