import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import api from '../services/api';
import RiskBadge from '../components/RiskBadge';

export default function AssessmentResultsPage() {
  const { sessionId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/screening/${sessionId}/result`)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.detail || 'Could not load screening result.'))
      .finally(() => setLoading(false));
  }, [sessionId]);

  if (loading) return <div className="p-8 text-center text-sm text-slate-500">Loading screening result...</div>;
  if (error) return <div className="p-4 rounded bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>;
  if (!data) return null;

  const svi = data.svi_assessment;

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3">
        <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
        <div className="text-xs text-emerald-900">
          <div className="font-semibold text-sm">Screening Submission Recorded ({data.session_code})</div>
          <p className="mt-0.5">Your information has been securely logged for authorized human review. Status: <strong>{data.status}</strong>.</p>
        </div>
      </div>

      {svi?.immediate_safety_flag && (
        <div className="bg-red-50 border border-red-300 rounded-xl p-4 flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-red-700 shrink-0 mt-0.5" />
          <div className="text-xs text-red-900">
            <div className="font-bold text-sm">Urgent Human-Review Safety Alert</div>
            <p className="mt-0.5">
              Potential immediate danger or self-harm indicators were detected. If you are in immediate danger, please call <strong>112</strong> or <strong>181</strong> or Tele-MANAS <strong>14416</strong> right now.
            </p>
          </div>
        </div>
      )}

      {svi && (
        <div className="bg-white rounded-xl border border-gov-border p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <div className="text-xs text-slate-500 uppercase tracking-wider">Stress Vulnerability Index (Prototype)</div>
              <div className="flex items-baseline gap-3 mt-1">
                <span className="text-3xl font-bold text-gov-navy">
                  {svi.svi_score !== null ? `${svi.svi_score} / 100` : 'N/A'}
                </span>
                <RiskBadge category={svi.risk_category} />
              </div>
            </div>
            <div className="text-right text-xs text-slate-600 space-y-1">
              <div>Modalities: <strong>{svi.modalities_used?.join(', ') || 'None'}</strong></div>
              <div>Confidence: <strong>{Math.round((svi.confidence || 0) * 100)}%</strong></div>
              <div>Review Priority: <strong className="uppercase">{svi.human_review_priority}</strong></div>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-gov-navy">Explainable Score Summary</h3>
            <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-lg border border-slate-200">
              {svi.explanation}
            </p>
          </div>

          {data.distress_indicators?.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-gov-navy">Detected Indicators</h3>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {data.distress_indicators.map((ind, idx) => (
                  <div key={idx} className="p-3 rounded-lg border border-slate-200 text-xs space-y-1">
                    <div className="flex items-center justify-between font-semibold text-slate-800">
                      <span className="capitalize">{ind.indicator_type.replaceAll('_', ' ')}</span>
                      <span className="text-slate-500">Weight: {ind.severity_weight}</span>
                    </div>
                    <p className="text-slate-600">{ind.context_notes}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.recommendations?.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-gov-navy">Recommended Support Pathways</h3>
              <div className="space-y-2">
                {data.recommendations.map((rec, idx) => (
                  <div key={idx} className="p-3.5 rounded-lg bg-teal-50/50 border border-teal-200 text-xs">
                    <div className="font-semibold text-gov-navy">{rec.title}</div>
                    <p className="text-slate-700 mt-0.5">{rec.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2 text-[11px] text-slate-600">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-slate-500" />
            <span><strong>Limitations:</strong> {svi.limitations}</span>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center text-xs">
        <Link to="/" className="text-gov-blue hover:underline">Return to Portal Home</Link>
        <Link to="/resources" className="px-4 py-2 rounded-lg bg-gov-navy text-white font-medium">View Support Helplines</Link>
      </div>
    </div>
  );
}
