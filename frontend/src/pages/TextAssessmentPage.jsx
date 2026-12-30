import React, { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { MessageSquareText, Send } from 'lucide-react';
import api from '../services/api';

export default function TextAssessmentPage() {
  const { sessionId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const code = params.get('code');
  const lang = params.get('lang') || 'en';

  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (text.trim().length < 5) {
      setError('Please enter a narrative of at least a few words.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await api.post(`/screening/${sessionId}/text-analysis`, {
        text,
        declared_language: lang,
      });
      navigate(`/screening/${sessionId}/result?code=${code || ''}`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Text analysis failed. Ensure consent was recorded.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto surface-card p-6 lg:p-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-primary-border pb-4">
        <div className="flex items-center gap-3">
          <MessageSquareText className="w-6 h-6 text-tertiary-accent" />
          <div>
            <h2 className="font-heading text-lg font-bold text-secondary-heading">Text-Based Narrative Assessment</h2>
            <p className="text-xs text-secondary-muted font-mono">
              Session: {code || `#${sessionId}`} &middot; Language: {lang.toUpperCase()}
            </p>
          </div>
        </div>
        <Link
          to={`/screening/${sessionId}/voice?code=${code || ''}&lang=${lang}`}
          className="text-xs font-medium text-tertiary-accent hover:underline"
        >
          Switch to Voice Upload
        </Link>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-[#FBE6E4] border border-[#EAB8B3] text-[#8E241C] text-xs">{error}</div>
      )}

      <form onSubmit={handleAnalyze} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-secondary-heading mb-2">
            Complaint / Distress Narrative (English, Hindi, Tamil, Telugu, Malayalam, or Kannada)
          </label>
          <textarea
            rows={7}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Describe what happened, any threats or safety concerns, and how you are feeling..."
            className="input-field leading-relaxed"
          />
        </div>

        <div className="flex items-center justify-between">
          <span className="font-mono text-xs text-secondary-muted">
            {text.trim() ? text.trim().split(/\s+/).length : 0} words
          </span>
          <button type="submit" disabled={loading} className="btn-tertiary">
            <Send className="w-4 h-4" />
            <span>{loading ? 'Analyzing...' : 'Submit for AI Screening'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
