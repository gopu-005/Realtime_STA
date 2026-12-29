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
    <div className="max-w-3xl mx-auto bg-white rounded-xl border border-gov-border p-6 shadow-sm space-y-5">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2.5">
          <Mic className="w-6 h-6 text-gov-blue" />
          <div>
            <h2 className="text-lg font-bold text-gov-navy">Voice-Based Screening Assessment</h2>
            <p className="text-xs text-slate-500">Session: {code || `#${sessionId}`} | Acoustic & Speech Analysis</p>
          </div>
        </div>
        <Link to={`/screening/${sessionId}/text?code=${code || ''}&lang=${lang}`} className="text-xs text-gov-blue hover:underline">
          Switch to Text Input
        </Link>
      </div>

      <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
        <strong>Note:</strong> Pitch, pauses, and speech patterns are never treated as direct proof of trauma. They assist human triage alongside narrative context.
      </div>

      {error && <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-3 text-center">
            <div className="text-xs font-semibold text-slate-700">Option A: Record Microphone</div>
            {!recording ? (
              <button
                type="button"
                onClick={startRecording}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium"
              >
                <Mic className="w-4 h-4" />
                <span>Start Recording</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium animate-pulse"
              >
                <Square className="w-4 h-4" />
                <span>Stop Recording</span>
              </button>
            )}
          </div>

          <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-3 text-center">
            <div className="text-xs font-semibold text-slate-700">Option B: Upload Audio File</div>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-medium cursor-pointer">
              <Upload className="w-4 h-4 text-gov-blue" />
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
          <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg">
            Selected audio: <strong>{file.name}</strong> ({(file.size / 1024).toFixed(1)} KB)
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Optional Spoken Summary / Transcript (if Whisper ASR is disabled)
          </label>
          <textarea
            rows={3}
            value={transcriptHint}
            onChange={(e) => setTranscriptHint(e.target.value)}
            placeholder="Optional: type or paste what was spoken in the recording..."
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={loading || !file}
          className="flex items-center gap-2 bg-gov-navy hover:bg-gov-blue text-white text-sm font-medium px-5 py-2.5 rounded-lg transition disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          <span>{loading ? 'Processing Audio & Acoustics...' : 'Upload & Run Voice Screening'}</span>
        </button>
      </form>
    </div>
  );
}
