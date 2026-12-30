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
    <div className="max-w-2xl surface-card p-6 lg:p-8 space-y-5">
      <div className="flex items-center gap-2.5 border-b border-primary-border pb-3">
        <PlusCircle className="w-6 h-6 text-tertiary-accent" />
        <div>
          <h2 className="font-heading text-lg font-bold text-secondary-heading">New Officer-Assisted Screening Session</h2>
          <p className="text-xs text-secondary-muted">Register complainant details, verify consent, and launch AI triage.</p>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-[#FBE6E4] border border-[#EAB8B3] text-[#8E241C] text-xs">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-secondary-heading mb-1.5">Intake Channel</label>
            <select value={channel} onChange={(e) => setChannel(e.target.value)} className="input-field">
              <option value="helpline_call">Helpline Call (14566)</option>
              <option value="walk_in">Walk-in Desk</option>
              <option value="web_portal">Web / Chat Referral</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-secondary-heading mb-1.5">Preferred Language</label>
            <select value={language} onChange={(e) => setLanguage(e.target.value)} className="input-field">
              <option value="en">English</option>
              <option value="hi">Hindi (हिन्दी)</option>
              <option value="ta">Tamil (தமிழ்)</option>
              <option value="te">Telugu (తెలుగు)</option>
              <option value="ml">Malayalam (മലയാളം)</option>
              <option value="kn">Kannada (ಕನ್ನಡ)</option>
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-secondary-body">
          <input type="checkbox" checked={isAnonymous} onChange={(e) => setIsAnonymous(e.target.checked)} className="rounded border-primary-border text-tertiary-base" />
          <span>Anonymous complainant (do not store name/contact)</span>
        </label>

        {!isAnonymous && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-secondary-heading mb-1.5">Complainant Name</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-heading mb-1.5">Contact Phone / Email</label>
              <input type="text" value={contact} onChange={(e) => setContact(e.target.value)} className="input-field" />
            </div>
          </div>
        )}

        <div className="bg-primary-canvas border border-primary-border rounded-lg p-3.5 space-y-2 text-xs">
          <label className="flex items-center gap-2 font-medium text-secondary-heading">
            <input type="checkbox" checked={consentGiven} onChange={(e) => setConsentGiven(e.target.checked)} className="rounded border-primary-border text-tertiary-base" />
            <span>Complainant gave explicit informed consent for AI screening &amp; human review</span>
          </label>
          <label className="flex items-center gap-2 text-secondary-body pl-5">
            <input type="checkbox" checked={consentVoice} onChange={(e) => setConsentVoice(e.target.checked)} className="rounded border-primary-border text-tertiary-base" />
            <span>Consent includes voice recording / acoustic screening</span>
          </label>
        </div>

        <div>
          <label className="block text-xs font-medium text-secondary-heading mb-1.5">Initial Screening Modality</label>
          <div className="flex gap-5 text-sm text-secondary-heading">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="radio" name="mode" checked={mode === 'text'} onChange={() => setMode('text')} className="text-tertiary-base" />
              <span>Text Narrative</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="radio" name="mode" checked={mode === 'voice'} onChange={() => setMode('voice')} className="text-tertiary-base" />
              <span>Voice / Audio</span>
            </label>
          </div>
        </div>

        <button type="submit" disabled={loading} className="btn-tertiary">
          {loading ? 'Creating Session...' : 'Start Screening Session'}
        </button>
      </form>
    </div>
  );
}
