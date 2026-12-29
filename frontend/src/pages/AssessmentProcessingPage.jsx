import React, { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

export default function AssessmentProcessingPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate(`/screening/${sessionId}/result`, { replace: true });
    }, 1000);
    return () => clearTimeout(timer);
  }, [sessionId, navigate]);

  return (
    <div className="max-w-md mx-auto mt-12 bg-white rounded-xl border border-gov-border p-8 text-center space-y-3 shadow-sm">
      <Loader2 className="w-8 h-8 text-gov-teal animate-spin mx-auto" />
      <h2 className="text-base font-bold text-gov-navy">Processing Screening Assessment</h2>
      <p className="text-xs text-slate-500">
        Running multilingual NLP, indicator extraction, and explainable SVI scoring...
      </p>
    </div>
  );
}
