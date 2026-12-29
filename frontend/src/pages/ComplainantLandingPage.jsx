import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Globe, HeartHandshake, Lock, MessageSquareText, Mic, ArrowRight } from 'lucide-react';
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
      <div className="bg-white rounded-xl border border-gov-border p-6 lg:p-8 shadow-sm grid lg:grid-cols-5 gap-8 items-start">
        <div className="lg:col-span-3 space-y-4">
          <span className="inline-block px-3 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-xs font-medium">
            Confidential Screening & Support Triage
          </span>
          <h2 className="text-2xl lg:text-3xl font-bold text-gov-navy">
            You are not alone. Share what happened safely.
          </h2>
          <p className="text-slate-600 text-sm leading-relaxed">
            This portal helps helpline officers and trained counsellors understand the urgency of your situation
            so you can be connected to appropriate human support—counselling, legal aid, or emergency assistance.
          </p>

          <div className="grid sm:grid-cols-3 gap-3 pt-2">
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <Lock className="w-5 h-5 text-gov-blue mb-1.5" />
              <div className="font-semibold text-xs text-gov-navy">Private & Encrypted</div>
              <p className="text-xs text-slate-600 mt-1">You can submit anonymously. Narratives are encrypted at rest.</p>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <MessageSquareText className="w-5 h-5 text-gov-teal mb-1.5" />
              <div className="font-semibold text-xs text-gov-navy">Text or Voice</div>
              <p className="text-xs text-slate-600 mt-1">Write your narrative or record/upload a voice message with consent.</p>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
              <HeartHandshake className="w-5 h-5 text-rose-600 mb-1.5" />
              <div className="font-semibold text-xs text-gov-navy">Human Review</div>
              <p className="text-xs text-slate-600 mt-1">AI only assists triage; trained human professionals review every case.</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleStart} className="lg:col-span-2 bg-slate-50 border border-gov-border rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-gov-navy font-semibold text-base">
            <Globe className="w-5 h-5 text-gov-teal" />
            <span>Begin Support Screening</span>
          </div>

          {error && <div className="p-2.5 rounded bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Preferred Language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-gov-teal"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="rounded border-slate-300 text-gov-teal focus:ring-gov-teal"
            />
            <span>Keep my identity anonymous (recommended if sharing a shared device)</span>
          </label>

          {!isAnonymous && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Name (Optional)</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Safe Contact Number / Email</label>
                <input
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="Phone or email for callback"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-gov-navy hover:bg-gov-blue text-white font-medium text-sm py-2.5 px-4 rounded-lg transition disabled:opacity-50"
          >
            <span>{loading ? 'Initializing...' : 'Continue to Consent & Privacy'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-[11px] text-slate-500 text-center">
            Looking for helpline numbers directly? <Link to="/resources" className="text-gov-blue underline">View Support Resources</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
