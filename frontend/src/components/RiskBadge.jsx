import React from 'react';

const STYLES = {
  Low: 'bg-[#E8F3EE] text-[#1D5B43] border-[#C5E0D3]',
  Moderate: 'bg-[#FBF3E2] text-[#855814] border-[#EAD5A8]',
  High: 'bg-[#FCECE4] text-[#9C421C] border-[#F0C8B6]',
  Critical: 'bg-[#FBE6E4] text-[#8E241C] border-[#EAB8B3] font-semibold',
  'Insufficient Evidence': 'bg-primary-subtle text-secondary-body border-primary-border',
  Pending: 'bg-primary-subtle text-secondary-muted border-primary-border',
};

export default function RiskBadge({ category }) {
  const cls = STYLES[category] || STYLES.Pending;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs border ${cls}`}>
      {category || 'Pending'}
    </span>
  );
}
