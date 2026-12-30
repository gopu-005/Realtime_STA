import React from 'react';
import { PhoneCall, Scale, HeartPulse, Shield } from 'lucide-react';

const HELPLINES = [
  { name: 'National Emergency Response', number: '112', desc: 'Immediate police, fire, and medical emergency dispatch.', icon: Shield },
  { name: 'Women Helpline (All India)', number: '181', desc: '24x7 support for women experiencing violence or distress.', icon: PhoneCall },
  { name: 'Tele-MANAS Mental Health', number: '14416', desc: '24x7 free tele-mental health counselling across India.', icon: HeartPulse },
  { name: 'CHILDLINE India', number: '1098', desc: 'Emergency outreach for children in distress.', icon: PhoneCall },
  { name: 'NALSA Free Legal Aid', number: '15100', desc: 'Free legal services and guidance for eligible citizens.', icon: Scale },
];

export default function SupportResourcesPage() {
  return (
    <div className="space-y-6">
      <div className="surface-card p-6 lg:p-8">
        <h2 className="font-heading text-xl font-bold text-secondary-heading">Verified Support &amp; Emergency Resources</h2>
        <p className="text-sm text-secondary-body mt-1">
          If you or someone you know is in immediate danger, please contact these official 24x7 helplines directly.
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
          {HELPLINES.map((h) => {
            const Icon = h.icon;
            return (
              <div key={h.number} className="p-4 rounded-lg border border-primary-border bg-primary-canvas space-y-2">
                <div className="flex items-center justify-between">
                  <Icon className="w-5 h-5 text-tertiary-accent" />
                  <span className="font-mono text-lg font-bold text-tertiary-base">{h.number}</span>
                </div>
                <div className="font-semibold text-sm text-secondary-heading">{h.name}</div>
                <p className="text-xs text-secondary-body leading-relaxed">{h.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
