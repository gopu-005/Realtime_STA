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

  // Review form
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

  if (loading) return <div className="p-8 text-center text-sm text-slate-500">Loading case details...</div>;
  if (!detail) return <div className="p-4 text-red-700 text-sm">{err || 'Case not found.'}</div>;

  const { summary, complainant, complaint_texts, transcript, acoustic_features, svi_assessment, distress_indicators, recommendations, reviews, status_history } = detail;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-xl border border-gov-border p-5 shadow-sm">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold text-gov-navy">{summary.session_code}</h2>
            <RiskBadge category={summary.ai_risk_category} />
            {summary.immediate_safety_flag && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-600 text-white text-xs font-semibold">
                <ShieldAlert className="w-3.5 h-3.5" /> Urgent Safety Flag
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Complainant Ref: {complainant?.reference_code} | Channel: {summary.intake_channel} | Status: <strong className="capitalize">{summary.status.replaceAll('_', ' ')}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select value={assignUserId} onChange={(e) => setAssignUserId(e.target.value)} className="rounded-lg border border-slate-300 px-2.5 py-1.5">
            <option value="">Assign to staff...</option>
            {staff.map((u) => (
              <option key={u.id} value={u.id}>{u.full_name} ({u.role})</option>
            ))}
          </select>
          <button onClick={handleAssign} className="px-3 py-1.5 rounded-lg bg-gov-teal text-white font-medium">Assign</button>

          <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="rounded-lg border border-slate-300 px-2.5 py-1.5">
            <option value="awaiting_review">Awaiting Review</option>
            <option value="reviewed">Reviewed</option>
            <option value="in_support">In Support</option>
            <option value="closed">Closed</option>
          </select>
          <button onClick={handleStatusUpdate} className="px-3 py-1.5 rounded-lg bg-slate-800 text-white font-medium">Update Status</button>
        </div>
      </div>

      {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">{msg}</div>}
      {err && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">{err}</div>}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          {/* Complaint Narratives */}
          <div className="bg-white rounded-xl border border-gov-border p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-semibold text-gov-navy">Original Complaint Narrative(s)</h3>
            {complaint_texts.length === 0 ? (
              <p className="text-xs text-slate-500">No written text submitted.</p>
            ) : (
              complaint_texts.map((t) => (
                <div key={t.id} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-800 whitespace-pre-wrap">
                  {t.content}
                </div>
              ))
            )}
          </div>

          {/* Voice Transcript & Acoustics */}
          {(transcript || acoustic_features) && (
            <div className="bg-white rounded-xl border border-gov-border p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-semibold text-gov-navy">Voice Transcript & Acoustic Indicators</h3>
              {transcript && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <div className="font-semibold text-slate-700">Transcript ({transcript.asr_engine}):</div>
                  <p className="text-slate-800">{transcript.text || '(No speech transcript available)'}</p>
                </div>
              )}
              {acoustic_features && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-2.5 rounded bg-slate-50 border">Duration: <strong>{acoustic_features.duration_seconds}s</strong></div>
                  <div className="p-2.5 rounded bg-slate-50 border">Speech Rate: <strong>{acoustic_features.speech_rate_wpm ?? '—'} WPM</strong></div>
                  <div className="p-2.5 rounded bg-slate-50 border">Pauses: <strong>{acoustic_features.pause_count}</strong></div>
                  <div className="p-2.5 rounded bg-slate-50 border">Pitch Mean: <strong>{acoustic_features.pitch_mean_hz ?? '—'} Hz</strong></div>
                </div>
              )}
            </div>
          )}

          {/* AI SVI & Indicators */}
          {svi_assessment && (
            <div className="bg-white rounded-xl border border-gov-border p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gov-navy">AI Screening Assessment (Separate from Human Decision)</h3>
                <span className="text-lg font-bold text-gov-navy">SVI: {svi_assessment.svi_score ?? 'N/A'} / 100</span>
              </div>
              <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border">{svi_assessment.explanation}</p>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {distress_indicators.map((d) => (
                  <div key={d.id} className="p-2.5 rounded border border-slate-200 text-xs">
                    <div className="font-semibold capitalize">{d.indicator_type.replaceAll('_', ' ')} (wt: {d.severity_weight})</div>
                    <div className="text-slate-600 mt-0.5">{d.supporting_evidence}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Past Human Reviews */}
          <div className="bg-white rounded-xl border border-gov-border p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-semibold text-gov-navy">Human Professional Reviews</h3>
            {reviews.length === 0 ? (
              <p className="text-xs text-slate-500">No human review recorded yet.</p>
            ) : (
              reviews.map((rv) => (
                <div key={rv.id} className="p-3.5 rounded-lg bg-teal-50/40 border border-teal-200 text-xs space-y-1">
                  <div className="flex justify-between font-semibold text-gov-navy">
                    <span>Reviewer: {rv.reviewer_name}</span>
                    <span className="uppercase">{rv.human_decision} → {rv.final_risk_category}</span>
                  </div>
                  <p className="text-slate-700">{rv.clinical_observations}</p>
                  {rv.override_reason && <p className="text-amber-800">Override reason: {rv.override_reason}</p>}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Human Review Form & History */}
        <div className="space-y-5">
          {['admin', 'counsellor'].includes(user?.role) && (
            <form onSubmit={handleReviewSubmit} className="bg-white rounded-xl border border-gov-border p-5 shadow-sm space-y-3.5">
              <div className="flex items-center gap-2 text-gov-navy font-semibold text-sm">
                <UserCheck className="w-4 h-4 text-gov-teal" />
                <span>Submit Professional Review</span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Decision on AI Suggestion</label>
                <select value={decision} onChange={(e) => setDecision(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs">
                  <option value="confirm">Confirm AI Assessment</option>
                  <option value="modify">Modify / Override Risk Level</option>
                  <option value="reject">Reject AI Suggestion</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Final Human Risk Category</label>
                <select value={finalRisk} onChange={(e) => setFinalRisk(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs">
                  <option value="Low">Low</option>
                  <option value="Moderate">Moderate</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>

              {decision !== 'confirm' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Override Reason (Required)</label>
                  <input
                    type="text"
                    required
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Professional Observations</label>
                <textarea
                  rows={4}
                  required
                  value={observations}
                  onChange={(e) => setObservations(e.target.value)}
                  placeholder="Record clinical/counselling observations and safety verification..."
                  className="w-full rounded-lg border border-slate-300 p-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Support Action / Referral</label>
                <input
                  type="text"
                  value={recommendedAction}
                  onChange={(e) => setRecommendedAction(e.target.value)}
                  placeholder="e.g., Scheduled tele-counselling with consent"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <button type="submit" className="w-full flex items-center justify-center gap-2 bg-gov-navy hover:bg-gov-blue text-white text-xs font-medium py-2.5 rounded-lg">
                <CheckCircle2 className="w-4 h-4" />
                <span>Save Human Review</span>
              </button>
            </form>
          )}

          <div className="bg-white rounded-xl border border-gov-border p-5 shadow-sm space-y-2.5">
            <h3 className="text-sm font-semibold text-gov-navy">Status Audit History</h3>
            <div className="space-y-2 text-xs">
              {status_history.map((h, i) => (
                <div key={i} className="border-l-2 border-gov-teal pl-3 py-0.5">
                  <div className="font-medium text-slate-800 capitalize">{h.new_status.replaceAll('_', ' ')}</div>
                  <div className="text-slate-500 text-[11px]">{h.reason}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
