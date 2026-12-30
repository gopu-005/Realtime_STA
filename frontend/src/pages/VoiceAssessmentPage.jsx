import React, { useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Mic, Square, Upload, Send } from 'lucide-react';
import api from '../services/api';

export default function VoiceAssessmentPage() {
  const { sessionId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const code = params.get('code');
  const lang = params.get('lang') || 'en';

  const [file, setFile] = useState(null);
  const [transcriptHint, setTranscriptHint] = useState('');
  const [recording, setRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  const startRecording = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const recordedFile = new File([blob], `recording_${Date.now()}.webm`, { type: 'audio/webm' });
        setFile(recordedFile);
        stream.getTracks().forEach((t) => t.stop());
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setRecording(true);
    } catch {
      setError('Microphone access was denied or unavailable. You can upload an audio file (.wav, .mp3, .webm, .ogg) instead.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please record or select an audio file.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (transcriptHint.trim()) {
        formData.append('transcript_hint', transcriptHint.trim());
      }
      await api.post(`/screening/${sessionId}/voice-analysis`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      navigate(`/screening/${sessionId}/result?code=${code || ''}`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Voice analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto surface-card p-6 lg:p-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-primary-border pb-4">
        <div className="flex items-center gap-3">
          <Mic className="w-6 h-6 text-tertiary-accent" />
          <div>
            <h2 className="font-heading text-lg font-bold text-secondary-heading">Voice-Based Screening Assessment</h2>
            <p className="text-xs text-secondary-muted font-mono">
              Session: {code || `#${sessionId}`} &middot; Acoustic &amp; Speech Analysis
            </p>
          </div>
        </div>
        <Link
          to={`/screening/${sessionId}/text?code=${code || ''}&lang=${lang}`}
          className="text-xs font-medium text-tertiary-accent hover:underline"
        >
          Switch to Text Input
        </Link>
      </div>

      <div className="p-3.5 rounded-lg bg-[#FBF3E2] border border-[#EAD5A8] text-xs text-[#855814]">
        <strong>Note:</strong> Pitch, pauses, and speech patterns are never treated as direct proof of trauma. They assist human triage alongside narrative context.
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-[#FBE6E4] border border-[#EAB8B3] text-[#8E241C] text-xs">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="p-5 rounded-lg border border-primary-border bg-primary-canvas space-y-3 text-center">
            <div className="text-xs font-semibold text-secondary-heading">Option A: Record Microphone</div>
            {!recording ? (
              <button
                type="button"
                onClick={startRecording}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#8E2F20] hover:bg-[#732418] text-primary-surface text-xs font-medium transition-colors"
              >
                <Mic className="w-4 h-4" />
                <span>Start Recording</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-shell text-primary-surface text-xs font-medium animate-pulse"
              >
                <Square className="w-4 h-4" />
                <span>Stop Recording</span>
              </button>
            )}
          </div>

          <div className="p-5 rounded-lg border border-primary-border bg-primary-canvas space-y-3 text-center">
            <div className="text-xs font-semibold text-secondary-heading">Option B: Upload Audio File</div>
            <label className="btn-secondary-outline text-xs cursor-pointer">
              <Upload className="w-4 h-4 text-tertiary-accent" />
              <span>Choose Audio (.wav, .mp3, .webm)</span>
              <input
                type="file"
                accept=".wav,.mp3,.ogg,.webm,.m4a,.flac"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {file && (
          <div className="text-xs text-[#1D5B43] bg-[#E8F3EE] border border-[#C5E0D3] px-3.5 py-2.5 rounded-lg">
            Selected audio: <strong>{file.name}</strong> ({(file.size / 1024).toFixed(1)} KB)
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-secondary-heading mb-1.5">
            Optional Spoken Summary / Transcript (if Whisper ASR is disabled)
          </label>
          <textarea
            rows={3}
            value={transcriptHint}
            onChange={(e) => setTranscriptHint(e.target.value)}
            placeholder="Optional: type or paste what was spoken in the recording..."
            className="input-field"
          />
        </div>

        <button type="submit" disabled={loading || !file} className="btn-tertiary">
          <Send className="w-4 h-4" />
          <span>{loading ? 'Processing Audio & Acoustics...' : 'Upload & Run Voice Screening'}</span>
        </button>
      </form>
    </div>
  );
}
