import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, FileText, Mic, ShieldCheck } from 'lucide-react';
import api from '../services/api';

export default function ConsentPrivacyPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const sessionId = params.get('sessionId');
  const sessionCode = params.get('code');
  const lang = params.get('lang') || 'en';

  const [consentGiven, setConsentGiven] = useState(false);
  const [consentText, setConsentText] = useState(true);
  const [consentVoice, setConsentVoice] = useState(false);
  const [consentHuman, setConsentHuman] = useState(true);
  const [mode, setMode] = useState('text');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!sessionId) {
      navigate('/');
      return;
    }
    if (!consentGiven) {
      setError('Please confirm informed consent to proceed.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await api.post('/consent', {
        session_id: Number(sessionId),
        consent_given: consentGiven,
        consent_text_analysis: consentText,
        consent_voice_analysis: consentVoice,
        consent_human_review: consentHuman,
        consented_by_label: 'complainant',
      });
      if (mode === 'voice' && consentVoice) {
        navigate(`/screening/${sessionId}/voice?code=${sessionCode}&lang=${lang}`);
      } else {
        navigate(`/screening/${sessionId}/text?code=${sessionCode}&lang=${lang}`);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to record consent.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto surface-card p-6 lg:p-8 space-y-6">
      <div className="flex items-start gap-3 border-b border-primary-border pb-4">
        <ShieldCheck className="w-7 h-7 text-tertiary-accent shrink-0 mt-0.5" />
        <div>
          <h2 className="font-heading text-xl font-bold text-secondary-heading">Informed Consent &amp; Privacy Notice</h2>
          {sessionCode && (
            <p className="text-xs text-secondary-muted mt-1">
              Session Reference: <strong className="font-mono text-secondary-heading">{sessionCode}</strong>
            </p>
          )}
        </div>
      </div>

      <div className="bg-primary-canvas border border-primary-border rounded-lg p-4 text-xs text-secondary-body space-y-2 leading-relaxed">
        <p><strong className="text-secondary-heading">What data is collected:</strong> Your written narrative and/or voice recording (only if you opt in).</p>
        <p><strong className="text-secondary-heading">Why it is processed:</strong> To assist trained helpline officers and counsellors in identifying distress indicators and prioritizing human support.</p>
        <p><strong className="text-secondary-heading">Who can access it:</strong> Only authorized helpline officers and counsellors with role-based access. All access is logged.</p>
        <p><strong className="text-secondary-heading">Retention &amp; limitations:</strong> Audio files are scheduled for automatic deletion after 30 days. This AI system is a screening aid only—not a medical diagnosis or automated police dispatch.</p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-[#FBE6E4] border border-[#EAB8B3] text-[#8E241C] text-xs">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2.5">
          <label className="flex items-start gap-2.5 text-sm text-secondary-heading cursor-pointer">
            <input
              type="checkbox"
              checked={consentGiven}
              onChange={(e) => setConsentGiven(e.target.checked)}
              className="mt-1 rounded border-primary-border text-tertiary-base focus:ring-tertiary-base"
            />
            <span>
              <strong>I give informed consent</strong> for my submitted information to be screened for distress indicators and reviewed by an authorized human professional.
            </span>
          </label>

          <label className="flex items-center gap-2.5 text-xs text-secondary-body cursor-pointer pl-6">
            <input type="checkbox" checked={consentText} onChange={(e) => setConsentText(e.target.checked)} className="rounded border-primary-border text-tertiary-base" />
            <span>Allow text-based NLP screening</span>
          </label>

          <label className="flex items-center gap-2.5 text-xs text-secondary-body cursor-pointer pl-6">
            <input type="checkbox" checked={consentVoice} onChange={(e) => setConsentVoice(e.target.checked)} className="rounded border-primary-border text-tertiary-base" />
            <span>Allow voice recording &amp; acoustic screening</span>
          </label>

          <label className="flex items-center gap-2.5 text-xs text-secondary-body cursor-pointer pl-6">
            <input type="checkbox" checked={consentHuman} onChange={(e) => setConsentHuman(e.target.checked)} className="rounded border-primary-border text-tertiary-base" />
            <span>Allow trained counsellor follow-up</span>
          </label>
        </div>

        {sessionId ? (
          <>
            <div className="pt-2">
              <div className="text-xs font-medium text-secondary-heading mb-2">Choose Assessment Mode:</div>
              <div className="grid sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setMode('text')}
                  className={`p-3.5 rounded-lg border text-left flex items-center gap-3 transition-colors ${
                    mode === 'text'
                      ? 'border-tertiary-base bg-tertiary-tint'
                      : 'border-primary-border bg-primary-canvas hover:bg-primary-subtle'
                  }`}
                >
                  <FileText className="w-5 h-5 text-tertiary-base" />
                  <div>
                    <div className="text-sm font-semibold text-secondary-heading">Text Narrative</div>
                    <div className="text-xs text-secondary-muted">Write what happened</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('voice');
                    setConsentVoice(true);
                  }}
                  className={`p-3.5 rounded-lg border text-left flex items-center gap-3 transition-colors ${
                    mode === 'voice'
                      ? 'border-tertiary-base bg-tertiary-tint'
                      : 'border-primary-border bg-primary-canvas hover:bg-primary-subtle'
                  }`}
                >
                  <Mic className="w-5 h-5 text-tertiary-accent" />
                  <div>
                    <div className="text-sm font-semibold text-secondary-heading">Voice Recording / Upload</div>
                    <div className="text-xs text-secondary-muted">Record or upload audio</div>
                  </div>
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-tertiary w-full">
              <CheckCircle2 className="w-4 h-4" />
              <span>{loading ? 'Saving Consent...' : 'Confirm Consent & Continue'}</span>
            </button>
          </>
        ) : (
          <div className="text-xs text-[#855814] bg-[#FBF3E2] border border-[#EAD5A8] p-3.5 rounded-lg">
            To begin a screening session with consent, please start from the{' '}
            <button type="button" onClick={() => navigate('/')} className="underline font-semibold">
              Complainant Portal Home
            </button>.
          </div>
        )}
      </form>
    </div>
  );
}
