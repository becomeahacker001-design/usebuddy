import React from 'react';
import { Clock, Headset, Mail, MapPin, Phone } from 'lucide-react';
import { ActiveView, HelpDeskTab } from '../types';

interface FooterProps {
  onNavigate: (view: ActiveView) => void;
  onOpenHelpDesk: (tab?: HelpDeskTab) => void;
  onRequestExit: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigate,
  onOpenHelpDesk,
  onRequestExit,
}) => {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Brand & Summary */}
        <div className="md:col-span-4 space-y-2.5">
          <p className="font-display font-bold text-white text-lg">UseBuddy</p>
          <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
            India&apos;s peer-to-peer rental marketplace for cameras, electronics, furniture, tools, lifestyle gear, and home tutors. All pricing in ₹ (INR) with simulated 90/10 return escrow.
          </p>
        </div>

        {/* Contact Us & Office Address Block + Help Desk & Support Link */}
        <div className="md:col-span-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold tracking-wide text-amber-400">
              Contact Us &amp; Office Address
            </h3>
            <button
              type="button"
              onClick={() => onOpenHelpDesk('chat')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400 hover:text-amber-300 underline underline-offset-2 transition-colors cursor-pointer"
            >
              <Headset className="w-3.5 h-3.5" />
              <span>Help Desk &amp; Support</span>
            </button>
          </div>
          <div className="space-y-2 text-xs text-slate-300">
            <p className="flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
              <span>UseBuddy Marketplace HQ, Malviya Nagar, Jaipur, Rajasthan 302017, India</span>
            </p>
            <p className="flex items-center gap-2 tabular-nums">
              <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Support: +91 141-402-8890</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <a
                href="mailto:support@usebuddy.in"
                className="hover:text-white underline underline-offset-2 transition-colors"
              >
                support@usebuddy.in
              </a>
            </p>
            <p className="flex items-center gap-2 text-slate-400">
              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Mon – Sat · 9:00 AM – 7:00 PM IST</span>
            </p>
          </div>
        </div>

        {/* Navigation & Exit Site */}
        <div className="md:col-span-3 flex flex-col items-start md:items-end justify-between gap-4">
          <div className="flex flex-col items-start md:items-end gap-2 text-xs font-medium">
            <button
              type="button"
              onClick={() => onNavigate('marketplace')}
              className="text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              Rent an Item
            </button>
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              List an Item
            </button>
            <button
              type="button"
              onClick={() => onNavigate('escrow')}
              className="text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              Active Rentals &amp; Escrow
            </button>
            <button
              type="button"
              onClick={() => onOpenHelpDesk('my_tickets')}
              className="text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              My Support Tickets
            </button>
            <button
              type="button"
              onClick={onRequestExit}
              className="text-slate-400 hover:text-amber-400 underline underline-offset-2 transition-colors cursor-pointer pt-1"
            >
              Exit Site
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            © {new Date().getFullYear()} UseBuddy India. Simulated Escrow Demo.
          </p>
        </div>
      </div>
    </footer>
  );
};
