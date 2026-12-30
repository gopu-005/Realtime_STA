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
    <div className="max-w-md mx-auto mt-12 surface-card p-8 text-center space-y-3">
      <Loader2 className="w-8 h-8 text-tertiary-accent animate-spin mx-auto" />
      <h2 className="font-heading text-base font-bold text-secondary-heading">Processing Screening Assessment</h2>
      <p className="text-xs text-secondary-muted">
        Running multilingual NLP, indicator extraction, and explainable SVI scoring...
      </p>
    </div>
  );
}
