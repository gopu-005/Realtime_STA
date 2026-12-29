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
    <div className="max-w-3xl mx-auto bg-white rounded-xl border border-gov-border p-6 shadow-sm space-y-5">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2.5">
          <MessageSquareText className="w-6 h-6 text-gov-teal" />
          <div>
            <h2 className="text-lg font-bold text-gov-navy">Text-Based Narrative Assessment</h2>
            <p className="text-xs text-slate-500">Session: {code || `#${sessionId}`} | Language: {lang.toUpperCase()}</p>
          </div>
        </div>
        <Link to={`/screening/${sessionId}/voice?code=${code || ''}&lang=${lang}`} className="text-xs text-gov-blue hover:underline">
          Switch to Voice Upload
        </Link>
      </div>

      {error && <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}

      <form onSubmit={handleAnalyze} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Complaint / Distress Narrative (English, Hindi, Tamil, Telugu, Malayalam, or Kannada)
          </label>
          <textarea
            rows={7}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Describe what happened, any threats or safety concerns, and how you are feeling..."
            className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-gov-teal"
          />
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500">{text.trim() ? text.trim().split(/\s+/).length : 0} words</span>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 bg-gov-navy hover:bg-gov-blue text-white text-sm font-medium px-5 py-2.5 rounded-lg transition disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{loading ? 'Analyzing...' : 'Submit for AI Screening'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
