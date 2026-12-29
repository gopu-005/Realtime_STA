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
    <div className="max-w-3xl mx-auto bg-white rounded-xl border border-gov-border p-6 lg:p-8 shadow-sm space-y-6">
      <div className="flex items-start gap-3 border-b border-slate-200 pb-4">
        <ShieldCheck className="w-7 h-7 text-gov-teal shrink-0 mt-0.5" />
        <div>
          <h2 className="text-xl font-bold text-gov-navy">Informed Consent & Privacy Notice</h2>
          {sessionCode && (
            <p className="text-xs text-slate-500 mt-0.5">Session Reference: <strong className="text-slate-700">{sessionCode}</strong></p>
          )}
        </div>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs text-slate-700 space-y-2 leading-relaxed">
        <p><strong>What data is collected:</strong> Your written narrative and/or voice recording (only if you opt in).</p>
        <p><strong>Why it is processed:</strong> To assist trained helpline officers and counsellors in identifying distress indicators and prioritizing human support.</p>
        <p><strong>Who can access it:</strong> Only authorized helpline officers and counsellors with role-based access. All access is logged.</p>
        <p><strong>Retention & limitations:</strong> Audio files are scheduled for automatic deletion after 30 days. This AI system is a screening aid only—not a medical diagnosis or automated police dispatch.</p>
      </div>

      {error && <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2.5">
          <label className="flex items-start gap-2.5 text-sm text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={consentGiven}
              onChange={(e) => setConsentGiven(e.target.checked)}
              className="mt-1 rounded border-slate-300 text-gov-teal"
            />
            <span>
              <strong>I give informed consent</strong> for my submitted information to be screened for distress indicators and reviewed by an authorized human professional.
            </span>
          </label>

          <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer pl-6">
            <input type="checkbox" checked={consentText} onChange={(e) => setConsentText(e.target.checked)} className="rounded border-slate-300" />
            <span>Allow text-based NLP screening</span>
          </label>

          <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer pl-6">
            <input type="checkbox" checked={consentVoice} onChange={(e) => setConsentVoice(e.target.checked)} className="rounded border-slate-300" />
            <span>Allow voice recording & acoustic screening</span>
          </label>

          <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer pl-6">
            <input type="checkbox" checked={consentHuman} onChange={(e) => setConsentHuman(e.target.checked)} className="rounded border-slate-300" />
            <span>Allow trained counsellor follow-up</span>
          </label>
        </div>

        {sessionId ? (
          <>
            <div className="pt-2">
              <div className="text-xs font-medium text-slate-700 mb-2">Choose Assessment Mode:</div>
              <div className="grid sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setMode('text')}
                  className={`p-3.5 rounded-lg border text-left flex items-center gap-3 transition ${
                    mode === 'text' ? 'border-gov-teal bg-teal-50/60' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <FileText className="w-5 h-5 text-gov-teal" />
                  <div>
                    <div className="text-sm font-semibold text-gov-navy">Text Narrative</div>
                    <div className="text-xs text-slate-500">Write what happened</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('voice');
                    setConsentVoice(true);
                  }}
                  className={`p-3.5 rounded-lg border text-left flex items-center gap-3 transition ${
                    mode === 'voice' ? 'border-gov-teal bg-teal-50/60' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Mic className="w-5 h-5 text-gov-blue" />
                  <div>
                    <div className="text-sm font-semibold text-gov-navy">Voice Recording / Upload</div>
                    <div className="text-xs text-slate-500">Record or upload audio</div>
                  </div>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-gov-navy hover:bg-gov-blue text-white font-medium text-sm py-2.5 px-4 rounded-lg transition"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{loading ? 'Saving Consent...' : 'Confirm Consent & Continue'}</span>
            </button>
          </>
        ) : (
          <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 p-3 rounded-lg">
            To begin a screening session with consent, please start from the{' '}
            <button type="button" onClick={() => navigate('/')} className="underline font-medium">
              Complainant Portal Home
            </button>.
          </div>
        )}
      </form>
    </div>
  );
}
