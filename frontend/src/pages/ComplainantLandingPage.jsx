import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Globe, HeartHandshake, Lock, MessageSquareText, ArrowRight } from 'lucide-react';
import api from '../services/api';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'te', label: 'తెలుగు (Telugu)' },
  { code: 'ml', label: 'മലയാളം (Malayalam)' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
];

export default function ComplainantLandingPage() {
  const navigate = useNavigate();
  const [language, setLanguage] = useState('en');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleStart = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/screening/create', {
        complainant_name: isAnonymous ? null : name,
        complainant_contact: isAnonymous ? null : contact,
        is_anonymous: isAnonymous,
        preferred_language: language,
        intake_channel: 'web_portal',
      });
      navigate(`/consent?sessionId=${res.data.session_id}&code=${res.data.session_code}&lang=${language}`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not start screening session.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="surface-card p-6 lg:p-9 grid lg:grid-cols-5 gap-8 items-start">
        <div className="lg:col-span-3 space-y-5">
          <span className="inline-block px-3 py-1 rounded-full bg-[#E8F3EE] text-[#1D5B43] border border-[#C5E0D3] text-xs font-medium">
            Confidential Screening &amp; Support Triage
          </span>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-secondary-heading leading-snug">
            You are not alone. Share what happened safely.
          </h2>
          <p className="text-secondary-body text-[15px] leading-relaxed">
            This portal helps helpline officers and trained counsellors understand the urgency of your situation
            so you can be connected to appropriate human support—counselling, legal aid, or emergency assistance.
          </p>

          <div className="grid sm:grid-cols-3 gap-3.5 pt-2">
            <div className="p-4 rounded-lg bg-primary-canvas border border-primary-border">
              <Lock className="w-5 h-5 text-tertiary-accent mb-2" />
              <div className="font-semibold text-xs text-secondary-heading">Private &amp; Encrypted</div>
              <p className="text-xs text-secondary-body mt-1 leading-relaxed">
                Submit anonymously. Narratives are encrypted at rest.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-primary-canvas border border-primary-border">
              <MessageSquareText className="w-5 h-5 text-tertiary-accent mb-2" />
              <div className="font-semibold text-xs text-secondary-heading">Text or Voice</div>
              <p className="text-xs text-secondary-body mt-1 leading-relaxed">
                Write your narrative or record/upload a voice message with consent.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-primary-canvas border border-primary-border">
              <HeartHandshake className="w-5 h-5 text-tertiary-base mb-2" />
              <div className="font-semibold text-xs text-secondary-heading">Human Review</div>
              <p className="text-xs text-secondary-body mt-1 leading-relaxed">
                AI only assists triage; trained human professionals review every case.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleStart} className="lg:col-span-2 bg-primary-canvas border border-primary-border rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 text-secondary-heading font-semibold text-base">
            <Globe className="w-5 h-5 text-tertiary-accent" />
            <span>Begin Support Screening</span>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-[#FBE6E4] border border-[#EAB8B3] text-[#8E241C] text-xs">{error}</div>
          )}

          <div>
            <label className="block text-xs font-medium text-secondary-heading mb-1.5">Preferred Language</label>
            <select value={language} onChange={(e) => setLanguage(e.target.value)} className="input-field">
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-secondary-body cursor-pointer">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="mt-0.5 rounded border-primary-border text-tertiary-base focus:ring-tertiary-base"
            />
            <span>Keep my identity anonymous (recommended if using a shared device)</span>
          </label>

          {!isAnonymous && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-secondary-heading mb-1">Name (Optional)</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary-heading mb-1">Safe Contact Number / Email</label>
                <input
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="Phone or email for callback"
                  className="input-field"
                />
              </div>
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-tertiary w-full">
            <span>{loading ? 'Initializing...' : 'Continue to Consent & Privacy'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-[11px] text-secondary-muted text-center">
            Looking for helpline numbers directly?{' '}
            <Link to="/resources" className="text-tertiary-accent font-medium hover:underline">
              View Support Resources
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
