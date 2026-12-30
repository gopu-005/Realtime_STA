import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, ShieldAlert, UserCheck } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import RiskBadge from '../components/RiskBadge';

export default function CaseDetailPage() {
  const { caseId } = useParams();
  const { user } = useAuth();
  const [detail, setDetail] = useState(null);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [decision, setDecision] = useState('confirm');
  const [finalRisk, setFinalRisk] = useState('Moderate');
  const [overrideReason, setOverrideReason] = useState('');
  const [observations, setObservations] = useState('');
  const [recommendedAction, setRecommendedAction] = useState('');
  const [assignUserId, setAssignUserId] = useState('');
  const [newStatus, setNewStatus] = useState('reviewed');

  const loadData = () => {
    setLoading(true);
    Promise.all([api.get(`/cases/${caseId}`), api.get('/users')])
      .then(([cRes, uRes]) => {
        setDetail(cRes.data);
        setStaff(uRes.data || []);
        const aiRisk = cRes.data.svi_assessment?.risk_category;
        if (['Low', 'Moderate', 'High', 'Critical'].includes(aiRisk)) {
          setFinalRisk(aiRisk);
        }
      })
      .catch((e) => setErr(e.response?.data?.detail || 'Failed to load case.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [caseId]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await api.post('/reviews', {
        session_id: Number(caseId),
        human_decision: decision,
        final_risk_category: finalRisk,
        override_reason: overrideReason || null,
        clinical_observations: observations,
        recommended_action: recommendedAction || null,
      });
      setMsg('Professional review saved and audit-logged.');
      setObservations('');
      setOverrideReason('');
      loadData();
    } catch (e2) {
      setErr(e2.response?.data?.detail || 'Could not submit review.');
    }
  };

  const handleAssign = async () => {
    if (!assignUserId) return;
    setMsg('');
    setErr('');
    try {
      await api.post(`/cases/${caseId}/assign`, {
        assigned_to_user_id: Number(assignUserId),
        assignment_role: 'counsellor',
      });
      setMsg('Case assigned successfully.');
      loadData();
    } catch (e2) {
      setErr(e2.response?.data?.detail || 'Assignment failed.');
    }
  };

  const handleStatusUpdate = async () => {
    setMsg('');
    setErr('');
    try {
      await api.put(`/cases/${caseId}/status`, { new_status: newStatus, reason: 'Manual case status update' });
      setMsg('Case status updated.');
      loadData();
    } catch (e2) {
      setErr(e2.response?.data?.detail || 'Status update failed.');
    }
  };

  if (loading) return <div className="p-8 text-center text-sm text-secondary-muted">Loading case details...</div>;
  if (!detail) return <div className="p-4 text-[#8E241C] text-sm">{err || 'Case not found.'}</div>;

  const { summary, complainant, complaint_texts, transcript, acoustic_features, svi_assessment, distress_indicators, reviews, status_history } = detail;

  return (
    <div className="space-y-6">
      <div className="surface-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="font-heading text-xl font-bold text-secondary-heading font-mono">{summary.session_code}</h2>
            <RiskBadge category={summary.ai_risk_category} />
            {summary.immediate_safety_flag && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#8E2F20] text-primary-surface text-xs font-semibold">
                <ShieldAlert className="w-3.5 h-3.5" /> Urgent Safety Flag
              </span>
            )}
          </div>
          <p className="text-xs text-secondary-muted mt-1">
            Complainant Ref: <span className="font-mono">{complainant?.reference_code}</span> &middot; Channel: {summary.intake_channel} &middot; Status:{' '}
            <strong className="capitalize text-secondary-heading">{summary.status.replaceAll('_', ' ')}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select value={assignUserId} onChange={(e) => setAssignUserId(e.target.value)} className="input-field w-auto py-1.5 text-xs">
            <option value="">Assign to staff...</option>
            {staff.map((u) => (
              <option key={u.id} value={u.id}>{u.full_name} ({u.role})</option>
            ))}
          </select>
          <button onClick={handleAssign} className="btn-tertiary py-1.5 px-3 text-xs">Assign</button>

          <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="input-field w-auto py-1.5 text-xs">
            <option value="awaiting_review">Awaiting Review</option>
            <option value="reviewed">Reviewed</option>
            <option value="in_support">In Support</option>
            <option value="closed">Closed</option>
          </select>
          <button onClick={handleStatusUpdate} className="btn-secondary-outline py-1.5 px-3 text-xs">Update Status</button>
        </div>
      </div>

      {msg && <div className="p-3 rounded-lg bg-[#E8F3EE] border border-[#C5E0D3] text-[#1D5B43] text-xs">{msg}</div>}
      {err && <div className="p-3 rounded-lg bg-[#FBE6E4] border border-[#EAB8B3] text-[#8E241C] text-xs">{err}</div>}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <div className="surface-card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-secondary-heading">Original Complaint Narrative(s)</h3>
            {complaint_texts.length === 0 ? (
              <p className="text-xs text-secondary-muted">No written text submitted.</p>
            ) : (
              complaint_texts.map((t) => (
                <div key={t.id} className="p-4 rounded-lg bg-primary-canvas border border-primary-border text-sm text-secondary-body leading-relaxed whitespace-pre-wrap">
                  {t.content}
                </div>
              ))
            )}
          </div>

          {(transcript || acoustic_features) && (
            <div className="surface-card p-5 space-y-3">
              <h3 className="text-sm font-semibold text-secondary-heading">Voice Transcript &amp; Acoustic Indicators</h3>
              {transcript && (
                <div className="p-3.5 rounded-lg bg-primary-canvas border border-primary-border text-xs space-y-1">
                  <div className="font-semibold text-secondary-heading">Transcript ({transcript.asr_engine}):</div>
                  <p className="text-secondary-body">{transcript.text || '(No speech transcript available)'}</p>
                </div>
              )}
              {acoustic_features && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-primary-canvas border border-primary-border">Duration: <strong className="font-mono">{acoustic_features.duration_seconds}s</strong></div>
                  <div className="p-2.5 rounded-lg bg-primary-canvas border border-primary-border">Speech Rate: <strong className="font-mono">{acoustic_features.speech_rate_wpm ?? '—'} WPM</strong></div>
                  <div className="p-2.5 rounded-lg bg-primary-canvas border border-primary-border">Pauses: <strong className="font-mono">{acoustic_features.pause_count}</strong></div>
                  <div className="p-2.5 rounded-lg bg-primary-canvas border border-primary-border">Pitch Mean: <strong className="font-mono">{acoustic_features.pitch_mean_hz ?? '—'} Hz</strong></div>
                </div>
              )}
            </div>
          )}

          {svi_assessment && (
            <div className="surface-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-secondary-heading">AI Screening Assessment (Separate from Human Decision)</h3>
                <span className="font-mono text-lg font-bold text-secondary-heading">SVI: {svi_assessment.svi_score ?? 'N/A'} / 100</span>
              </div>
              <p className="text-xs text-secondary-body bg-primary-canvas p-3.5 rounded-lg border border-primary-border leading-relaxed">
                {svi_assessment.explanation}
              </p>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {distress_indicators.map((d) => (
                  <div key={d.id} className="p-3 rounded-lg border border-primary-border bg-primary-canvas text-xs">
                    <div className="font-semibold text-secondary-heading capitalize">
                      {d.indicator_type.replaceAll('_', ' ')} <span className="font-mono text-secondary-muted">(wt: {d.severity_weight})</span>
                    </div>
                    <div className="text-secondary-body mt-0.5">{d.supporting_evidence}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="surface-card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-secondary-heading">Human Professional Reviews</h3>
            {reviews.length === 0 ? (
              <p className="text-xs text-secondary-muted">No human review recorded yet.</p>
            ) : (
              reviews.map((rv) => (
                <div key={rv.id} className="p-4 rounded-lg bg-[#E8F3EE]/50 border border-[#C5E0D3] text-xs space-y-1">
                  <div className="flex justify-between font-semibold text-secondary-heading">
                    <span>Reviewer: {rv.reviewer_name}</span>
                    <span className="uppercase">{rv.human_decision} &rarr; {rv.final_risk_category}</span>
                  </div>
                  <p className="text-secondary-body">{rv.clinical_observations}</p>
                  {rv.override_reason && <p className="text-[#855814]">Override reason: {rv.override_reason}</p>}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-5">
          {['admin', 'counsellor'].includes(user?.role) && (
            <form onSubmit={handleReviewSubmit} className="surface-card p-5 space-y-3.5">
              <div className="flex items-center gap-2 text-secondary-heading font-semibold text-sm">
                <UserCheck className="w-4 h-4 text-tertiary-accent" />
                <span>Submit Professional Review</span>
              </div>

              <div>
                <label className="block text-xs font-medium text-secondary-heading mb-1">Decision on AI Suggestion</label>
                <select value={decision} onChange={(e) => setDecision(e.target.value)} className="input-field text-xs">
                  <option value="confirm">Confirm AI Assessment</option>
                  <option value="modify">Modify / Override Risk Level</option>
                  <option value="reject">Reject AI Suggestion</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-secondary-heading mb-1">Final Human Risk Category</label>
                <select value={finalRisk} onChange={(e) => setFinalRisk(e.target.value)} className="input-field text-xs">
                  <option value="Low">Low</option>
                  <option value="Moderate">Moderate</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>

              {decision !== 'confirm' && (
                <div>
                  <label className="block text-xs font-medium text-secondary-heading mb-1">Override Reason (Required)</label>
                  <input
                    type="text"
                    required
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    className="input-field text-xs"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-secondary-heading mb-1">Professional Observations</label>
                <textarea
                  rows={4}
                  required
                  value={observations}
                  onChange={(e) => setObservations(e.target.value)}
                  placeholder="Record clinical/counselling observations and safety verification..."
                  className="input-field text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-secondary-heading mb-1">Support Action / Referral</label>
                <input
                  type="text"
                  value={recommendedAction}
                  onChange={(e) => setRecommendedAction(e.target.value)}
                  placeholder="e.g., Scheduled tele-counselling with consent"
                  className="input-field text-xs"
                />
              </div>

              <button type="submit" className="btn-tertiary w-full text-xs">
                <CheckCircle2 className="w-4 h-4" />
                <span>Save Human Review</span>
              </button>
            </form>
          )}

          <div className="surface-card p-5 space-y-2.5">
            <h3 className="text-sm font-semibold text-secondary-heading">Status Audit History</h3>
            <div className="space-y-2 text-xs">
              {status_history.map((h, i) => (
                <div key={i} className="border-l-2 border-tertiary-accent pl-3 py-0.5">
                  <div className="font-medium text-secondary-heading capitalize">{h.new_status.replaceAll('_', ' ')}</div>
                  <div className="text-secondary-muted text-[11px]">{h.reason}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
