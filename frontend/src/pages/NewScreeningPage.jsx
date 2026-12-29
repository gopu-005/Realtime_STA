import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle } from 'lucide-react';
import api from '../services/api';

export default function NewScreeningPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [language, setLanguage] = useState('en');
  const [channel, setChannel] = useState('helpline_call');
  const [consentGiven, setConsentGiven] = useState(true);
  const [consentVoice, setConsentVoice] = useState(true);
  const [mode, setMode] = useState('text');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!consentGiven) {
      setError('Verbal or written informed consent must be confirmed before screening.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const sRes = await api.post('/screening/create', {
        complainant_name: isAnonymous ? null : name,
        complainant_contact: isAnonymous ? null : contact,
        is_anonymous: isAnonymous,
        preferred_language: language,
        intake_channel: channel,
      });
      const sid = sRes.data.session_id;
      const scode = sRes.data.session_code;

      await api.post('/consent', {
        session_id: sid,
        consent_given: true,
        consent_text_analysis: true,
        consent_voice_analysis: consentVoice,
        consent_human_review: true,
        consented_by_label: 'officer_verified_verbal_consent',
      });

      if (mode === 'voice') {
        navigate(`/screening/${sid}/voice?code=${scode}&lang=${language}`);
      } else {
        navigate(`/screening/${sid}/text?code=${scode}&lang=${language}`);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create screening session.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl bg-white rounded-xl border border-gov-border p-6 shadow-sm space-y-5">
      <div className="flex items-center gap-2.5 border-b border-slate-200 pb-3">
        <PlusCircle className="w-6 h-6 text-gov-teal" />
        <div>
          <h2 className="text-lg font-bold text-gov-navy">New Officer-Assisted Screening Session</h2>
          <p className="text-xs text-slate-500">Register complainant details, verify consent, and launch AI triage.</p>
        </div>
      </div>

      {error && <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Intake Channel</label>
            <select value={channel} onChange={(e) => setChannel(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option value="helpline_call">Helpline Call (14566)</option>
              <option value="walk_in">Walk-in Desk</option>
              <option value="web_portal">Web / Chat Referral</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Preferred Language</label>
            <select value={language} onChange={(e) => setLanguage(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option value="en">English</option>
              <option value="hi">Hindi (हिन्दी)</option>
              <option value="ta">Tamil (தமிழ்)</option>
              <option value="te">Telugu (తెలుగు)</option>
              <option value="ml">Malayalam (മലയാളം)</option>
              <option value="kn">Kannada (ಕನ್ನಡ)</option>
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-700">
          <input type="checkbox" checked={isAnonymous} onChange={(e) => setIsAnonymous(e.target.checked)} />
          <span>Anonymous complainant (do not store name/contact)</span>
        </label>

        {!isAnonymous && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Complainant Name</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Contact Phone / Email</label>
              <input type="text" value={contact} onChange={(e) => setContact(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
          </div>
        )}

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2 text-xs">
          <label className="flex items-center gap-2 font-medium text-slate-800">
            <input type="checkbox" checked={consentGiven} onChange={(e) => setConsentGiven(e.target.checked)} />
            <span>Complainant gave explicit informed consent for AI screening & human review</span>
          </label>
          <label className="flex items-center gap-2 text-slate-700 pl-5">
            <input type="checkbox" checked={consentVoice} onChange={(e) => setConsentVoice(e.target.checked)} />
            <span>Consent includes voice recording / acoustic screening</span>
          </label>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Initial Screening Modality</label>
          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-1.5">
              <input type="radio" name="mode" checked={mode === 'text'} onChange={() => setMode('text')} />
              <span>Text Narrative</span>
            </label>
            <label className="flex items-center gap-1.5">
              <input type="radio" name="mode" checked={mode === 'voice'} onChange={() => setMode('voice')} />
              <span>Voice / Audio</span>
            </label>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="bg-gov-navy hover:bg-gov-blue text-white text-sm font-medium px-5 py-2.5 rounded-lg transition disabled:opacity-50"
        >
          {loading ? 'Creating Session...' : 'Start Screening Session'}
        </button>
      </form>
    </div>
  );
}
