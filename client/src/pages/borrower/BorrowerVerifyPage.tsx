import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Banknote,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Info,
  Printer,
  ShieldX,
  XCircle,
} from 'lucide-react';
import { useParams } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorState,
  Input,
  LogoMark,
  Skeleton,
  Stepper,
  useToast,
} from '../../components/ui';
import { apiFetch } from '../../lib/api';
import { cn } from '../../lib/cn';
import { formatDate, formatDateTime, formatINR } from '../../lib/format';

interface BorrowerPayload {
  state: 'otp_required' | 'ready' | 'already_answered' | 'expired';
  simulatedOtp: string | null;
  attemptsRemaining: number;
  verificationStatus: string;
  borrowerComment: string | null;
  respondedAt: string | null;
  maskedAccount: string;
  maskedPhone: string;
  borrowerFirstName: string;
  overdueAmount: number;
  caseStatus: string;
  note: {
    visitDate: string;
    agentFirstName: string;
    outcome: string;
    noteText: string;
    promiseDate: string | null;
  } | null;
  payment: {
    id: string;
    idempotency_key: string;
    amount: number;
    method: string;
    status: string;
    receipt_no: string | null;
    confirmed_at: string | null;
  } | null;
  receipt: {
    id: string;
    receipt_no: string;
    amount: number;
    masked_account: string;
    issued_at: string;
  } | null;
}

type ResponseChoice = 'confirm' | 'corrected' | 'denied' | 'paid_cash';

export function BorrowerVerifyPage() {
  const { token } = useParams<{ token: string }>();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [otpError, setOtpError] = useState('');
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  const [choice, setChoice] = useState<ResponseChoice | null>(null);
  const [correctText, setCorrectText] = useState('');
  const [denyComment, setDenyComment] = useState('');
  const [cashAmount, setCashAmount] = useState('');
  const [cashDate, setCashDate] = useState(new Date().toISOString().slice(0, 10));
  const [cashRef, setCashRef] = useState('');

  const [promiseDate, setPromiseDate] = useState('');
  const [activePayment, setActivePayment] = useState<{ idempotencyKey: string; amount: number } | null>(null);
  const [gatewayLog, setGatewayLog] = useState<string[]>([]);

  useEffect(() => {
    document.title = 'Verify Visit — RecoverIQ';
  }, []);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['borrower', token],
    queryFn: () => apiFetch<BorrowerPayload>(`/b/${token}`),
    enabled: Boolean(token),
    retry: false,
  });

  const otpMutation = useMutation({
    mutationFn: (otp: string) =>
      apiFetch(`/b/${token}/verify-otp`, {
        method: 'POST',
        body: JSON.stringify({ otp }),
      }),
    onSuccess: () => {
      setOtpError('');
      queryClient.invalidateQueries({ queryKey: ['borrower', token] });
    },
    onError: (err) => {
      setOtpError(err instanceof Error ? err.message : 'Invalid OTP');
      queryClient.invalidateQueries({ queryKey: ['borrower', token] });
    },
  });

  const respondMutation = useMutation({
    mutationFn: () => {
      if (!choice) throw new Error('Select a response');
      if (choice === 'confirm') {
        return apiFetch(`/b/${token}/respond`, { method: 'POST', body: JSON.stringify({ action: 'confirm' }) });
      }
      if (choice === 'corrected') {
        return apiFetch(`/b/${token}/respond`, {
          method: 'POST',
          body: JSON.stringify({ action: 'corrected', comment: correctText }),
        });
      }
      if (choice === 'denied') {
        return apiFetch(`/b/${token}/respond`, {
          method: 'POST',
          body: JSON.stringify({ action: 'denied', comment: denyComment }),
        });
      }
      return apiFetch(`/b/${token}/respond`, {
        method: 'POST',
        body: JSON.stringify({
          action: 'paid_cash',
          claimedAmount: Number(cashAmount),
          claimedDate: cashDate,
          claimedReference: cashRef || undefined,
        }),
      });
    },
    onSuccess: () => {
      toast('Your response has been recorded.', 'success');
      queryClient.invalidateQueries({ queryKey: ['borrower', token] });
    },
    onError: (err) => toast(err instanceof Error ? err.message : 'Could not save response', 'error'),
  });

  const promiseMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/b/${token}/promise`, {
        method: 'POST',
        body: JSON.stringify({ dueDate: promiseDate }),
      }),
    onSuccess: () => {
      toast('Promise-to-pay date saved.', 'success');
      queryClient.invalidateQueries({ queryKey: ['borrower', token] });
    },
    onError: (err) => toast(err instanceof Error ? err.message : 'Unable to save promise', 'error'),
  });

  const initPaymentMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ paymentId: string; idempotencyKey: string; amount: number }>(`/b/${token}/payment`, {
        method: 'POST',
        body: JSON.stringify({}),
      }),
    onSuccess: (res) => {
      setActivePayment({ idempotencyKey: res.idempotencyKey, amount: res.amount });
      queryClient.invalidateQueries({ queryKey: ['borrower', token] });
    },
    onError: (err) => toast(err instanceof Error ? err.message : 'Unable to initiate payment', 'error'),
  });

  const gatewayMutation = useMutation({
    mutationFn: ({ idempotencyKey, outcome }: { idempotencyKey: string; outcome: 'paid' | 'failed' }) =>
      apiFetch<{ alreadyConfirmed: boolean; payment: { status: string; receipt_no: string | null } }>(
        `/b/${token}/simulate-gateway`,
        {
          method: 'POST',
          body: JSON.stringify({ idempotencyKey, outcome }),
        }
      ),
    onSuccess: (res) => {
      const note = res.alreadyConfirmed
        ? `Idempotent check: already paid (Receipt ${res.payment.receipt_no}) — no duplicate created.`
        : `Gateway returned ${res.payment.status}${res.payment.receipt_no ? ` · Receipt ${res.payment.receipt_no}` : ''}.`;
      setGatewayLog((prev) => [note, ...prev]);
      toast(note, res.payment.status === 'paid' ? 'success' : 'error');
      queryClient.invalidateQueries({ queryKey: ['borrower', token] });
    },
    onError: (err) => toast(err instanceof Error ? err.message : 'Gateway error', 'error'),
  });

  const handleOtpChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '');
    if (clean.length > 1) {
      const pasted = clean.slice(0, 6).split('');
      const next = [...otpDigits];
      for (let i = 0; i < 6; i++) next[i] = pasted[i] || '';
      setOtpDigits(next);
      const focusIdx = Math.min(5, pasted.length);
      otpRefs.current[focusIdx]?.focus();
      return;
    }
    const next = [...otpDigits];
    next[index] = clean;
    setOtpDigits(next);
    if (clean && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const stepIndex = !data
    ? 0
    : data.state === 'otp_required'
      ? 0
      : data.state === 'ready'
        ? 2
        : 3;

  const isInvalidToken = isError && error instanceof Error && error.message.toLowerCase().includes('invalid');

  const activeIdemKey = activePayment?.idempotencyKey || data?.payment?.idempotency_key;

  return (
    <div className="min-h-screen bg-app text-fg flex flex-col">
      <header className="h-14 bg-surface border-b border-border px-4 flex items-center justify-center print:hidden">
        <div className="w-full max-w-md flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-fg">
            <LogoMark className="h-6 w-6" />
            <span className="text-sm">RecoverIQ</span>
          </div>
          {data?.maskedAccount && (
            <span className="text-xs text-fg-muted tabular-nums">Account {data.maskedAccount}</span>
          )}
        </div>
      </header>

      <main className="flex-1 w-full max-w-md mx-auto px-4 py-6 pb-28 space-y-5 text-base animate-page-in">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-44 w-full" />
          </div>
        ) : isInvalidToken ? (
          <Card>
            <CardContent className="p-6 text-center space-y-3">
              <div className="h-11 w-11 rounded-full mx-auto bg-danger-bg border border-danger-border flex items-center justify-center text-danger-text">
                <ShieldX className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <h1 className="text-lg font-semibold text-fg">Invalid verification link</h1>
              <p className="text-sm text-fg-secondary">
                This link is not recognised. Please check the SMS you received or contact your lender.
              </p>
            </CardContent>
          </Card>
        ) : isError || !data ? (
          <ErrorState message="Unable to load verification details." onRetry={() => refetch()} />
        ) : data.state === 'expired' ? (
          <Card>
            <CardContent className="p-6 text-center space-y-3">
              <div className="h-11 w-11 rounded-full mx-auto bg-warning-bg border border-warning-border flex items-center justify-center text-warning-text">
                <Clock className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <h1 className="text-lg font-semibold text-fg">Verification link expired</h1>
              <p className="text-sm text-fg-secondary">
                The response window for account {data.maskedAccount} has closed. Your record has been marked
                unconfirmed.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="print:hidden">
              <Stepper steps={['Verify', 'Review note', 'Respond', 'Done']} currentStep={stepIndex} />
            </div>

            {/* Step 1: OTP */}
            {data.state === 'otp_required' && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Verify your identity</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-fg-secondary">
                    Hello {data.borrowerFirstName}, enter the 6-digit code sent to{' '}
                    <span className="tabular-nums font-medium text-fg">{data.maskedPhone}</span> to review the visit
                    note for account <span className="tabular-nums font-medium text-fg">{data.maskedAccount}</span>.
                  </p>

                  {data.simulatedOtp && (
                    <div className="p-3 rounded-sm bg-info-bg border border-info-border text-xs text-info-text flex items-start gap-2">
                      <Info className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.75} />
                      <div>
                        <span className="font-semibold">SIMULATED OTP:</span>{' '}
                        <span className="tabular-nums font-bold tracking-wider">{data.simulatedOtp}</span>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-between gap-2 pt-1">
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          otpRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                        maxLength={6}
                        aria-label={`OTP digit ${idx + 1}`}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        className="w-12 h-13 text-center text-lg font-semibold tabular-nums rounded-sm border border-border bg-surface text-fg focus:border-accent focus:ring-2 focus:ring-accent-border focus:outline-none"
                      />
                    ))}
                  </div>

                  <div aria-live="polite" className="min-h-5">
                    {otpError && <p className="text-xs text-danger-text animate-error-in">{otpError}</p>}
                  </div>

                  <p className="text-xs text-fg-muted tabular-nums">{data.attemptsRemaining} attempt(s) remaining</p>

                  <Button
                    className="w-full h-12"
                    disabled={otpDigits.join('').length !== 6}
                    loading={otpMutation.isPending}
                    onClick={() => otpMutation.mutate(otpDigits.join(''))}
                  >
                    Verify &amp; view visit note
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Step 2 & 3: Review note & respond */}
            {data.state === 'ready' && data.note && (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">What our agent recorded</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div className="grid grid-cols-2 gap-2 text-xs text-fg-secondary">
                      <div>
                        <span className="text-fg-muted block">Visit date</span>
                        <span className="font-medium text-fg tabular-nums">{formatDate(data.note.visitDate)}</span>
                      </div>
                      <div>
                        <span className="text-fg-muted block">Agent</span>
                        <span className="font-medium text-fg">{data.note.agentFirstName}</span>
                      </div>
                      <div>
                        <span className="text-fg-muted block">Overdue amount</span>
                        <span className="font-medium text-fg tabular-nums">{formatINR(data.overdueAmount)}</span>
                      </div>
                      {data.note.promiseDate && (
                        <div>
                          <span className="text-fg-muted block">Promise date</span>
                          <span className="font-medium text-fg tabular-nums">
                            {formatDate(data.note.promiseDate)}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="p-3.5 rounded-sm bg-subtle border border-border text-sm text-fg leading-relaxed">
                      {data.note.noteText}
                    </div>
                  </CardContent>
                </Card>

                <div className="space-y-2.5">
                  <p className="text-xs font-medium uppercase tracking-wider text-fg-muted">
                    Is this record accurate?
                  </p>

                  {(
                    [
                      {
                        id: 'confirm',
                        title: 'Confirm',
                        desc: 'Yes, this matches what we discussed.',
                        icon: CheckCircle2,
                      },
                      {
                        id: 'corrected',
                        title: 'Correct',
                        desc: 'Some details or amounts are wrong.',
                        icon: Edit3,
                      },
                      {
                        id: 'denied',
                        title: 'Deny',
                        desc: 'This visit or conversation did not happen.',
                        icon: XCircle,
                      },
                      {
                        id: 'paid_cash',
                        title: 'I paid cash',
                        desc: 'I already paid cash to the agent.',
                        icon: Banknote,
                      },
                    ] as const
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const selected = choice === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setChoice(opt.id)}
                        className={cn(
                          'w-full text-left p-4 rounded-md border transition-colors duration-150 cursor-pointer flex items-start gap-3 min-h-14',
                          selected
                            ? 'border-accent bg-accent-tint'
                            : 'border-border bg-surface hover:border-border-strong'
                        )}
                      >
                        <Icon
                          className={cn('h-5 w-5 shrink-0 mt-0.5', selected ? 'text-accent' : 'text-fg-muted')}
                          strokeWidth={1.75}
                        />
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-fg">{opt.title}</p>
                          <p className="text-xs text-fg-secondary mt-0.5">{opt.desc}</p>
                        </div>
                        {selected && (
                          <span className="h-5 w-5 rounded-full bg-accent text-white flex items-center justify-center shrink-0">
                            <Check className="h-3.5 w-3.5" strokeWidth={2} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {choice === 'corrected' && (
                  <Card>
                    <CardContent className="p-4 space-y-2">
                      <label className="block text-xs font-medium text-fg-secondary">What is wrong?</label>
                      <textarea
                        rows={3}
                        value={correctText}
                        onChange={(e) => setCorrectText(e.target.value)}
                        placeholder="Describe the accurate date, amount, or statement..."
                        className="w-full p-3 rounded-sm border border-border bg-surface text-base text-fg focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent-border"
                      />
                    </CardContent>
                  </Card>
                )}

                {choice === 'denied' && (
                  <Card>
                    <CardContent className="p-4 space-y-2">
                      <label className="block text-xs font-medium text-fg-secondary">
                        Additional details (optional)
                      </label>
                      <textarea
                        rows={2}
                        value={denyComment}
                        onChange={(e) => setDenyComment(e.target.value)}
                        placeholder="Add any context for our review team..."
                        className="w-full p-3 rounded-sm border border-border bg-surface text-base text-fg focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent-border"
                      />
                    </CardContent>
                  </Card>
                )}

                {choice === 'paid_cash' && (
                  <Card>
                    <CardContent className="p-4 space-y-3">
                      <Input
                        label="Cash amount paid (₹)"
                        type="number"
                        inputMode="numeric"
                        value={cashAmount}
                        onChange={(e) => setCashAmount(e.target.value)}
                        placeholder={String(data.overdueAmount)}
                      />
                      <Input
                        label="Date paid"
                        type="date"
                        value={cashDate}
                        onChange={(e) => setCashDate(e.target.value)}
                      />
                      <Input
                        label="Receipt / reference (optional)"
                        value={cashRef}
                        onChange={(e) => setCashRef(e.target.value)}
                        placeholder="e.g. Handwritten slip #12"
                      />
                    </CardContent>
                  </Card>
                )}

                <div className="fixed bottom-0 inset-x-0 bg-surface border-t border-border p-3 z-20">
                  <div className="max-w-md mx-auto">
                    <Button
                      className="w-full h-12"
                      disabled={!choice}
                      loading={respondMutation.isPending}
                      onClick={() => respondMutation.mutate()}
                    >
                      Submit verification response
                    </Button>
                  </div>
                </div>
              </>
            )}

            {/* Step 4: Already answered / Confirmed / Receipt */}
            {data.state === 'already_answered' && (
              <div className="space-y-4">
                {data.receipt ? (
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                      <div>
                        <Badge dot tone="green">
                          Payment confirmed
                        </Badge>
                        <CardTitle className="text-base mt-2">Payment Receipt</CardTitle>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="print:hidden"
                        onClick={() => window.print()}
                      >
                        <Printer className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Print
                      </Button>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                      <div className="flex justify-between py-2 border-b border-border">
                        <span className="text-fg-secondary">Receipt no.</span>
                        <span className="font-semibold tabular-nums">{data.receipt.receipt_no}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-border">
                        <span className="text-fg-secondary">Account</span>
                        <span className="font-medium tabular-nums">{data.receipt.masked_account}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-border">
                        <span className="text-fg-secondary">Amount paid</span>
                        <span className="font-semibold text-success-text tabular-nums">
                          {formatINR(data.receipt.amount)}
                        </span>
                      </div>
                      <div className="flex justify-between py-2">
                        <span className="text-fg-secondary">Confirmed at</span>
                        <span className="tabular-nums">{formatDateTime(data.receipt.issued_at)}</span>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <Card>
                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-center gap-2">
                        {data.verificationStatus === 'confirmed' ? (
                          <CheckCircle2 className="h-5 w-5 text-success-dot" strokeWidth={1.75} />
                        ) : (
                          <AlertCircle className="h-5 w-5 text-warning-dot" strokeWidth={1.75} />
                        )}
                        <h1 className="text-base font-semibold text-fg">
                          {data.verificationStatus === 'confirmed'
                            ? 'Visit record confirmed'
                            : 'Mismatch reported — case paused for review'}
                        </h1>
                      </div>
                      <p className="text-sm text-fg-secondary">
                        {data.verificationStatus === 'confirmed'
                          ? 'Thank you for confirming. You can set a promise-to-pay date or pay online below.'
                          : 'A manager will review your statement before any further action is taken.'}
                      </p>
                      {data.borrowerComment && (
                        <div className="p-3 rounded-sm bg-subtle border border-border text-xs text-fg-secondary">
                          Your note: {data.borrowerComment}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {data.verificationStatus === 'confirmed' && !data.receipt && (
                  <>
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">Set a promise-to-pay date</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <Input
                          label="Promise date"
                          type="date"
                          value={promiseDate}
                          onChange={(e) => setPromiseDate(e.target.value)}
                        />
                        <Button
                          variant="secondary"
                          className="w-full h-11"
                          disabled={!promiseDate}
                          loading={promiseMutation.isPending}
                          onClick={() => promiseMutation.mutate()}
                        >
                          Save promise date
                        </Button>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">Pay overdue balance ({formatINR(data.overdueAmount)})</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {!activeIdemKey ? (
                          <Button
                            className="w-full h-12"
                            loading={initPaymentMutation.isPending}
                            onClick={() => initPaymentMutation.mutate()}
                          >
                            Proceed to mock payment
                          </Button>
                        ) : (
                          <div className="p-3.5 rounded-sm bg-info-bg border border-info-border space-y-3">
                            <p className="text-xs font-semibold text-info-text">
                              Dev Panel: Simulate Payment Gateway
                            </p>
                            <p className="text-xs text-info-text tabular-nums">
                              Idempotency key: {activeIdemKey}
                            </p>
                            <div className="grid grid-cols-2 gap-2">
                              <Button
                                size="sm"
                                loading={gatewayMutation.isPending}
                                onClick={() =>
                                  gatewayMutation.mutate({ idempotencyKey: activeIdemKey, outcome: 'paid' })
                                }
                              >
                                Gateway confirm
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                loading={gatewayMutation.isPending}
                                onClick={() =>
                                  gatewayMutation.mutate({ idempotencyKey: activeIdemKey, outcome: 'failed' })
                                }
                              >
                                Simulate fail
                              </Button>
                            </div>
                            {gatewayLog.length > 0 && (
                              <div className="space-y-1 text-xs text-fg-secondary pt-1">
                                {gatewayLog.map((line, i) => (
                                  <p key={i}>{line}</p>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
