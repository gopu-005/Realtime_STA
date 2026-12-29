import React from 'react';

const STYLES = {
  Low: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Moderate: 'bg-amber-100 text-amber-800 border-amber-200',
  High: 'bg-orange-100 text-orange-800 border-orange-200',
  Critical: 'bg-red-100 text-red-800 border-red-300 font-semibold',
  'Insufficient Evidence': 'bg-slate-100 text-slate-700 border-slate-300',
  Pending: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function RiskBadge({ category }) {
  const cls = STYLES[category] || STYLES.Pending;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs border ${cls}`}>
      {category || 'Pending'}
    </span>
  );
}
