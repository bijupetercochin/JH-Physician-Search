import React from 'react';
import { Loader2, CheckCircle2 } from 'lucide-react';

interface ProcessingStatusProps {
  total: number;
  processed: number;
  isComplete: boolean;
  elapsedTime: number;
}

export function ProcessingStatus({ total, processed, isComplete, elapsedTime }: ProcessingStatusProps) {
  if (total === 0) return null;

  const percentage = Math.round((processed / total) * 100);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex items-center gap-6">
      <div className="flex-1 space-y-2">
        <div className="flex justify-between text-sm font-medium text-slate-700">
          <div className="flex items-center gap-2">
            <span>Processing Physicians</span>
            <span className="text-slate-400 font-normal">|</span>
            <span className="text-indigo-600 font-bold">{formatTime(elapsedTime)}</span>
          </div>
          <span>{processed} / {total} ({percentage}%)</span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
          <div
            className="bg-indigo-600 h-2.5 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${percentage}%` }}
          ></div>
        </div>
      </div>
      <div className="shrink-0 flex items-center justify-center w-12 h-12 rounded-full bg-slate-50 border border-slate-100">
        {isComplete ? (
          <CheckCircle2 className="w-6 h-6 text-emerald-500" />
        ) : (
          <Loader2 className="w-6 h-6 text-indigo-600 animate-spin" />
        )}
      </div>
    </div>
  );
}
