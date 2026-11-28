import React from 'react';
import { CheckCircle2, RotateCcw, Wrench } from 'lucide-react';

interface SessionEndedScreenProps {
  onReturn: () => void;
}

export const SessionEndedScreen: React.FC<SessionEndedScreenProps> = ({ onReturn }) => {
  return (
    <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-slate-800 border border-slate-700 rounded-2xl p-8 sm:p-10 text-center shadow-xl">
        <div className="w-14 h-14 rounded-xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <div className="inline-flex items-center gap-2 text-amber-400 font-display font-bold text-sm mb-2">
          <Wrench className="w-4 h-4" />
          <span>UseBuddy</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-white mb-3">
          Session Ended
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed mb-8">
          You have safely exited the UseBuddy tool rental marketplace. Your tool listings and escrow rental records remain saved in Firebase.
        </p>
        <button
          type="button"
          onClick={onReturn}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Return to UseBuddy
        </button>
      </div>
    </div>
  );
};
