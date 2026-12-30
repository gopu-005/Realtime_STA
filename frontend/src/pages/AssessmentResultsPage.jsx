import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Info, ShieldAlert } from 'lucide-react';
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

  if (loading) return <div className="p-8 text-center text-sm text-secondary-muted">Loading screening result...</div>;
  if (error) return <div className="p-4 rounded-lg bg-[#FBE6E4] border border-[#EAB8B3] text-[#8E241C] text-sm">{error}</div>;
  if (!data) return null;

  const svi = data.svi_assessment;

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="bg-[#E8F3EE] border border-[#C5E0D3] rounded-xl p-4 flex items-start gap-3">
        <CheckCircle2 className="w-5 h-5 text-[#1D5B43] shrink-0 mt-0.5" />
        <div className="text-xs text-[#1D5B43]">
          <div className="font-semibold text-sm">
            Screening Submission Recorded (<span className="font-mono">{data.session_code}</span>)
          </div>
          <p className="mt-0.5">
            Your information has been securely logged for authorized human review. Status: <strong className="capitalize">{data.status.replaceAll('_', ' ')}</strong>.
          </p>
        </div>
      </div>

      {svi?.immediate_safety_flag && (
        <div className="bg-[#FBE6E4] border border-[#EAB8B3] rounded-xl p-4 flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-[#8E241C] shrink-0 mt-0.5" />
          <div className="text-xs text-[#8E241C]">
            <div className="font-bold text-sm">Urgent Human-Review Safety Alert</div>
            <p className="mt-0.5 leading-relaxed">
              Potential immediate danger or self-harm indicators were detected. If you are in immediate danger, please call{' '}
              <strong>112</strong> or <strong>181</strong> or Tele-MANAS <strong>14416</strong> right now.
            </p>
          </div>
        </div>
      )}

      {svi && (
        <div className="surface-card p-6 lg:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-primary-border pb-4">
            <div>
              <div className="text-xs text-secondary-muted uppercase tracking-wider">Stress Vulnerability Index (Prototype)</div>
              <div className="flex items-baseline gap-3 mt-1.5">
                <span className="font-mono text-3xl font-bold text-secondary-heading">
                  {svi.svi_score !== null ? `${svi.svi_score} / 100` : 'N/A'}
                </span>
                <RiskBadge category={svi.risk_category} />
              </div>
            </div>
            <div className="text-right text-xs text-secondary-body space-y-1">
              <div>Modalities: <strong className="text-secondary-heading">{svi.modalities_used?.join(', ') || 'None'}</strong></div>
              <div>Confidence: <strong className="font-mono text-secondary-heading">{Math.round((svi.confidence || 0) * 100)}%</strong></div>
              <div>Review Priority: <strong className="uppercase text-secondary-heading">{svi.human_review_priority}</strong></div>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-secondary-heading">Explainable Score Summary</h3>
            <p className="text-xs text-secondary-body leading-relaxed bg-primary-canvas p-4 rounded-lg border border-primary-border">
              {svi.explanation}
            </p>
          </div>

          {data.distress_indicators?.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-secondary-heading">Detected Indicators</h3>
              <div className="grid sm:grid-cols-2 gap-3">
                {data.distress_indicators.map((ind, idx) => (
                  <div key={idx} className="p-3.5 rounded-lg border border-primary-border bg-primary-canvas text-xs space-y-1">
                    <div className="flex items-center justify-between font-semibold text-secondary-heading">
                      <span className="capitalize">{ind.indicator_type.replaceAll('_', ' ')}</span>
                      <span className="font-mono text-secondary-muted">Weight: {ind.severity_weight}</span>
                    </div>
                    <p className="text-secondary-body">{ind.context_notes}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.recommendations?.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-secondary-heading">Recommended Support Pathways</h3>
              <div className="space-y-2.5">
                {data.recommendations.map((rec, idx) => (
                  <div key={idx} className="p-4 rounded-lg bg-[#E8F3EE]/60 border border-[#C5E0D3] text-xs">
                    <div className="font-semibold text-secondary-heading">{rec.title}</div>
                    <p className="text-secondary-body mt-1 leading-relaxed">{rec.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="p-3.5 rounded-lg bg-primary-canvas border border-primary-border flex items-start gap-2.5 text-[11px] text-secondary-muted">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-secondary-muted" />
            <span><strong className="text-secondary-body">Limitations:</strong> {svi.limitations}</span>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center text-xs">
        <Link to="/" className="text-tertiary-accent font-medium hover:underline">Return to Portal Home</Link>
        <Link to="/resources" className="btn-tertiary">View Support Helplines</Link>
      </div>
    </div>
  );
}
