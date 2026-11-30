import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Banknote, FileText, Link2, MapPin, Mic, MicOff } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorState,
  Input,
  Modal,
  Select,
  Skeleton,
  Timeline,
  TimelineEntry,
  useToast,
} from '../../components/ui';
import { CaseStatusBadge, RiskBadge } from '../../components/cases/StatusBadge';
import { LeafletMap } from '../../components/map/LeafletMap';
import { apiFetch } from '../../lib/api';
import { cn } from '../../lib/cn';
import { formatINR } from '../../lib/format';

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface CaseDetailResponse {
  case: {
    id: string;
    account_id: string;
    borrower_name: string;
    borrower_phone: string;
    borrower_address: string;
    city: string;
    pincode: string;
    loan_type: string;
    overdue_amount: number;
    days_overdue: number;
    bucket: string;
    status: string;
    risk_score: number | null;
    risk_reasons: string[];
    pin_lat: number | null;
    pin_lng: number | null;
  };
  visits: Array<{ id: string; lat: number | null; lng: number | null; distance_flagged: number; checked_in_at: string }>;
  notes: Array<{ id: string; note_text: string; outcome: string; created_at: string }>;
  verifications: Array<{ id: string; token: string; otp_code: string; status: string; created_at: string }>;
  payments: Array<{ id: string; amount: number; method: string; status: string; created_at: string }>;
}

export function AgentCaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [checkinOpen, setCheckinOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [collectOpen, setCollectOpen] = useState(false);

  // Geolocation state
  const [coords, setCoords] = useState<{ lat: number; lng: number; accuracy?: number } | null>(null);
  const [geoError, setGeoError] = useState('');

  // Note + Speech state
  const [noteText, setNoteText] = useState('');
  const [outcome, setOutcome] = useState<'met' | 'not_home' | 'refused' | 'paid_cash'>('met');
  const [promiseDate, setPromiseDate] = useState('');
  const [speechLang, setSpeechLang] = useState('en-IN');
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const [lastToken, setLastToken] = useState<{ token: string; otpCode: string } | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['case', id],
    queryFn: () => apiFetch<CaseDetailResponse>(`/cases/${id}`),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (data?.case.account_id) {
      document.title = `${data.case.account_id} — RecoverIQ`;
    }
  }, [data?.case.account_id]);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
    );

  const toggleMic = () => {
    if (!speechSupported) {
      toast('Voice input is not supported in this browser; please type your note.', 'info');
      return;
    }
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const Ctor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionInstance }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionInstance }).webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = speechLang;
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript || '';
      if (transcript) {
        setNoteText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => {
      setListening(false);
      toast('Could not capture voice; please type your note.', 'error');
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const captureLocation = () => {
    setGeoError('');
    if (!navigator.geolocation) {
      setGeoError('Geolocation is unavailable on this device.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy),
        });
      },
      (err) => {
        setGeoError(err.message || 'Location permission denied.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const checkinMutation = useMutation({
    mutationFn: (payload: { lat: number; lng: number; accuracy?: number }) =>
      apiFetch<{ distanceKm: number | null; distanceFlagged: number }>(`/agent/cases/${id}/checkin`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (res) => {
      toast(
        res.distanceFlagged
          ? `Check-in saved (flagged: ${res.distanceKm} km from borrower PIN).`
          : 'GPS check-in saved.',
        res.distanceFlagged ? 'info' : 'success'
      );
      setCheckinOpen(false);
      queryClient.invalidateQueries({ queryKey: ['case', id] });
      queryClient.invalidateQueries({ queryKey: ['agent'] });
    },
    onError: (err) => toast(err instanceof Error ? err.message : 'Check-in failed', 'error'),
  });

  const noteMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ verificationToken: string; otpCode: string }>(`/agent/cases/${id}/note`, {
        method: 'POST',
        body: JSON.stringify({
          note_text: noteText,
          outcome,
          promise_date: promiseDate || null,
        }),
      }),
    onSuccess: (res) => {
      toast('Visit note saved. Borrower verification link generated.', 'success');
      setLastToken({ token: res.verificationToken, otpCode: res.otpCode });
      setNoteOpen(false);
      setNoteText('');
      queryClient.invalidateQueries({ queryKey: ['case', id] });
      queryClient.invalidateQueries({ queryKey: ['agent'] });
    },
    onError: (err) => toast(err instanceof Error ? err.message : 'Could not save note', 'error'),
  });

  const paymentLinkMutation = useMutation({
    mutationFn: () => apiFetch(`/agent/cases/${id}/payment-link`, { method: 'POST', body: JSON.stringify({}) }),
    onSuccess: () => {
      toast('Pending payment link created and simulated SMS queued.', 'success');
      setCollectOpen(false);
      queryClient.invalidateQueries({ queryKey: ['case', id] });
    },
    onError: (err) => toast(err instanceof Error ? err.message : 'Failed to send link', 'error'),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }
  if (isError || !data) {
    return <ErrorState onRetry={() => refetch()} />;
  }

  const c = data.case;
  const timeline: TimelineEntry[] = [
    ...data.visits.map((v) => ({
      id: `v-${v.id}`,
      title: 'GPS check-in',
      subtitle: v.distance_flagged ? 'Distance flag triggered' : 'Location verified',
      timestamp: v.checked_in_at,
      badge: 'Visit',
      tone: (v.distance_flagged ? 'red' : 'info') as 'red' | 'info',
    })),
    ...data.notes.map((n) => ({
      id: `n-${n.id}`,
      title: `Note (${n.outcome.replace('_', ' ')})`,
      subtitle: n.note_text,
      timestamp: n.created_at,
      badge: 'Note',
      tone: 'amber' as const,
    })),
    ...data.payments.map((p) => ({
      id: `p-${p.id}`,
      title: `Payment ${p.status} · ${formatINR(p.amount)}`,
      subtitle: `Method: ${p.method}`,
      timestamp: p.created_at,
      badge: p.status,
      tone: (p.status === 'paid' ? 'green' : 'amber') as 'green' | 'amber',
    })),
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return (
    <div className="space-y-4 pb-24">
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/agent"
          className="h-10 px-3 rounded-md border border-border bg-surface text-xs font-medium text-fg-secondary inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          Worklist
        </Link>
        <div className="flex items-center gap-2">
          <RiskBadge score={c.risk_score} />
          <CaseStatusBadge status={c.status} />
        </div>
      </div>

      {lastToken && (
        <div className="p-3.5 rounded-md bg-info-bg border border-info-border text-xs text-info-text space-y-1">
          <p className="font-semibold">Simulated verification link generated</p>
          <p className="tabular-nums">
            Link:{' '}
            <Link to={`/b/${lastToken.token}`} className="underline font-medium">
              /b/{lastToken.token}
            </Link>{' '}
            · OTP: <strong>{lastToken.otpCode}</strong>
          </p>
        </div>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-fg-muted tabular-nums">{c.account_id}</p>
              <CardTitle className="text-base mt-0.5">{c.borrower_name}</CardTitle>
            </div>
            <p className="text-xl font-semibold text-fg tabular-nums">{formatINR(c.overdue_amount)}</p>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 text-xs text-fg-secondary">
          <p className="tabular-nums">Phone: {c.borrower_phone}</p>
          <p>
            {c.borrower_address}, {c.city} · PIN {c.pincode}
          </p>
          <p className="tabular-nums">
            {c.loan_type} · {c.days_overdue} days overdue ({c.bucket})
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {c.risk_reasons.map((r) => (
              <Badge key={r} tone="neutral">
                {r}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Contact history</CardTitle>
        </CardHeader>
        <CardContent>
          <Timeline entries={timeline} />
        </CardContent>
      </Card>

      {/* Sticky bottom action bar */}
      <div className="fixed bottom-14 inset-x-0 bg-surface border-t border-border p-3 z-20">
        <div className="max-w-2xl mx-auto grid grid-cols-3 gap-2">
          <Button
            variant="secondary"
            className="h-11"
            onClick={() => {
              setCheckinOpen(true);
              captureLocation();
            }}
          >
            <MapPin className="h-4 w-4" strokeWidth={1.75} />
            Check in
          </Button>
          <Button variant="primary" className="h-11" onClick={() => setNoteOpen(true)}>
            <FileText className="h-4 w-4" strokeWidth={1.75} />
            Visit note
          </Button>
          <Button variant="secondary" className="h-11" onClick={() => setCollectOpen(true)}>
            <Banknote className="h-4 w-4" strokeWidth={1.75} />
            Collect
          </Button>
        </div>
      </div>

      {/* Check-in Modal */}
      <Modal open={checkinOpen} onClose={() => setCheckinOpen(false)} title="Field GPS check-in">
        <div className="space-y-4">
          <LeafletMap
            className="h-52"
            center={
              coords
                ? [coords.lat, coords.lng]
                : c.pin_lat && c.pin_lng
                  ? [c.pin_lat, c.pin_lng]
                  : [19.076, 72.8777]
            }
            markers={[
              ...(coords ? [{ id: 'me', lat: coords.lat, lng: coords.lng, title: 'Your GPS location' }] : []),
              ...(c.pin_lat && c.pin_lng
                ? [{ id: 'pin', lat: c.pin_lat, lng: c.pin_lng, title: `Borrower PIN ${c.pincode}` }]
                : []),
            ]}
          />

          {geoError && (
            <div className="p-3 rounded-sm bg-warning-bg border border-warning-border text-xs text-warning-text space-y-2">
              <p>{geoError}</p>
              {c.pin_lat && c.pin_lng && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setCoords({ lat: c.pin_lat!, lng: c.pin_lng!, accuracy: 50 })}
                >
                  Use PIN centroid fallback
                </Button>
              )}
            </div>
          )}

          {coords && (
            <p className="text-xs text-fg-secondary tabular-nums">
              Coordinates: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
              {coords.accuracy ? ` (±${coords.accuracy}m)` : ''}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCheckinOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!coords}
              loading={checkinMutation.isPending}
              onClick={() => coords && checkinMutation.mutate(coords)}
            >
              Save check-in
            </Button>
          </div>
        </div>
      </Modal>

      {/* Visit Note Modal */}
      <Modal open={noteOpen} onClose={() => setNoteOpen(false)} title="Record visit note">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <Select
              label="Outcome"
              value={outcome}
              onChange={(e) => setOutcome(e.target.value as typeof outcome)}
              options={[
                { value: 'met', label: 'Met borrower' },
                { value: 'not_home', label: 'Not home' },
                { value: 'refused', label: 'Refused' },
                { value: 'paid_cash', label: 'Paid cash' },
              ]}
            />
            <Select
              label="Voice language"
              value={speechLang}
              onChange={(e) => setSpeechLang(e.target.value)}
              options={[
                { value: 'en-IN', label: 'English (India)' },
                { value: 'hi-IN', label: 'Hindi' },
                { value: 'mr-IN', label: 'Marathi' },
              ]}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-fg-secondary">Borrower statement</label>
              <button
                type="button"
                onClick={toggleMic}
                className={cn(
                  'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors duration-150 cursor-pointer',
                  listening
                    ? 'bg-accent-tint border-accent-border text-accent-text ring-2 ring-accent-border'
                    : 'bg-subtle border-border text-fg-secondary hover:text-fg'
                )}
              >
                {speechSupported ? (
                  <Mic className="h-3.5 w-3.5" strokeWidth={1.75} />
                ) : (
                  <MicOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
                <span>{!speechSupported ? 'Mic unsupported' : listening ? 'Listening...' : 'Voice input'}</span>
              </button>
            </div>
            <textarea
              rows={4}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Record reason for non-payment, borrower statement, or cash details..."
              className="w-full p-3 rounded-sm bg-surface border border-border text-sm text-fg focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent-border"
            />
          </div>

          <Input
            label="Promise-to-pay date (optional)"
            type="date"
            value={promiseDate}
            onChange={(e) => setPromiseDate(e.target.value)}
          />

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setNoteOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={noteText.trim().length < 5}
              loading={noteMutation.isPending}
              onClick={() => noteMutation.mutate()}
            >
              Save note & send verification
            </Button>
          </div>
        </div>
      </Modal>

      {/* Collect Payment Modal */}
      <Modal open={collectOpen} onClose={() => setCollectOpen(false)} title="Collect payment (mock)">
        <div className="space-y-3">
          <p className="text-xs text-fg-secondary">
            Neither option marks the case paid immediately. Payment links require gateway confirmation; cash claims
            require borrower verification and manager approval.
          </p>
          <Button
            className="w-full h-11"
            loading={paymentLinkMutation.isPending}
            onClick={() => paymentLinkMutation.mutate()}
          >
            <Link2 className="h-4 w-4" strokeWidth={1.75} />
            Send payment link ({formatINR(c.overdue_amount)})
          </Button>
          <Button
            variant="secondary"
            className="w-full h-11"
            onClick={() => {
              setCollectOpen(false);
              setOutcome('paid_cash');
              setNoteOpen(true);
            }}
          >
            <Banknote className="h-4 w-4" strokeWidth={1.75} />
            Record cash claim via visit note
          </Button>
        </div>
      </Modal>
    </div>
  );
}
