import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, FileSpreadsheet, MapPin, ShieldCheck, Users } from 'lucide-react';
import { PublicShell } from '../../components/layout/PublicShell';
import { Badge, Card, CardContent } from '../../components/ui';
import { CaseStatusBadge, RiskBadge } from '../../components/cases/StatusBadge';
import { cn } from '../../lib/cn';
import { formatINR } from '../../lib/format';

const HOW_IT_WORKS = [
  { step: '01', title: 'Upload accounts', desc: 'Import overdue CSVs with duplicate account checks.' },
  { step: '02', title: 'Score & route', desc: 'Rule-based risk score assigns field or digital track.' },
  { step: '03', title: 'Allocate & visit', desc: 'Assign by PIN and workload; log GPS check-ins and notes.' },
  { step: '04', title: 'Borrower verifies', desc: 'Borrower confirms, corrects, or disputes the visit note.' },
  { step: '05', title: 'Confirm payment', desc: 'Gateway-verified settlement updates every portal.' },
];

const PORTALS = [
  {
    title: 'Field Agent',
    tag: 'Mobile-first',
    desc: 'Prioritised worklist, GPS check-in, voice-to-text visit notes, and payment capture.',
    icon: MapPin,
  },
  {
    title: 'L2 Manager',
    tag: 'Team Lead',
    desc: 'Case allocation by PIN and bucket, team activity map, promise tracking, and disputes.',
    icon: Users,
  },
  {
    title: 'L1 Manager',
    tag: 'Senior Control',
    desc: 'CSV intake, staff role approvals, scoring rules, escalations, and full audit log.',
    icon: FileSpreadsheet,
  },
  {
    title: 'Executive',
    tag: 'View-only',
    desc: 'Collection rate, ageing buckets, regional recovery, and agent performance.',
    icon: ShieldCheck,
  },
];

export function LandingPage() {
  const stepsRef = useRef<HTMLDivElement>(null);
  const [lineDrawn, setLineDrawn] = useState(false);

  useEffect(() => {
    document.title = 'RecoverIQ — Unified Loan Recovery';
    const el = stepsRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setLineDrawn(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <PublicShell>
      {/* Hero */}
      <section className="bg-dot-subtle border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <Badge dot tone="accent">
              Unified Loan Recovery Platform
            </Badge>
            <h1
              className="text-3xl sm:text-5xl font-semibold text-fg tracking-tight leading-tight"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              One case per overdue account. Shared from visit to settlement.
            </h1>
            <p className="text-base text-fg-secondary leading-relaxed max-w-xl">
              RecoverIQ replaces disconnected spreadsheets with a single auditable record across field agents,
              managers, executives, and borrowers.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/login"
                className="h-11 px-5 rounded-md bg-accent text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-accent-hover transition-colors duration-150 active:translate-y-px"
              >
                <span>Sign in to portal</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Link>
              <Link
                to="/signup"
                className="h-11 px-5 rounded-md bg-surface border border-border text-fg text-sm font-medium inline-flex items-center hover:bg-subtle hover:border-border-strong transition-colors duration-150"
              >
                Request access
              </Link>
            </div>
          </div>

          {/* Crafted product mock */}
          <div className="lg:col-span-6">
            <Card className="overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border bg-subtle flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-semibold text-fg tabular-nums">LN20260042</span>
                  <CaseStatusBadge status="noted" />
                </div>
                <RiskBadge score={78} />
              </div>
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-fg">Ramesh Kulkarni</p>
                    <p className="text-xs text-fg-muted mt-0.5">Personal Loan · Dadar West, 400028</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-fg-muted">Overdue</p>
                    <p className="text-lg font-semibold text-fg tabular-nums">{formatINR(28500)}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <span className="px-2 py-0.5 rounded-sm bg-subtle border border-border text-xs text-fg-secondary">
                    68 days overdue
                  </span>
                  <span className="px-2 py-0.5 rounded-sm bg-subtle border border-border text-xs text-fg-secondary">
                    3 missed EMIs
                  </span>
                  <span className="px-2 py-0.5 rounded-sm bg-subtle border border-border text-xs text-fg-secondary">
                    Field track
                  </span>
                </div>

                <div className="pt-3 border-t border-border space-y-2.5">
                  <p className="text-xs font-medium uppercase tracking-wider text-fg-muted">
                    Borrower verification row
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="px-3 py-2 rounded-sm border border-success-border bg-success-bg text-success-text text-xs font-medium flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Confirm
                    </div>
                    <div className="px-3 py-2 rounded-sm border border-border bg-surface text-fg-secondary text-xs font-medium text-center">
                      Correct
                    </div>
                    <div className="px-3 py-2 rounded-sm border border-border bg-surface text-fg-secondary text-xs font-medium text-center">
                      Deny
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Problem strip */}
      <section id="product" className="border-b border-border bg-surface py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-10">
          <div>
            <p className="text-xs font-medium text-accent-text uppercase tracking-wider">No duplicate chasing</p>
            <h2 className="text-base font-semibold text-fg mt-2">One persistent case record</h2>
            <p className="text-sm text-fg-secondary mt-1.5 leading-relaxed">
              Every account ID maps to one case with a single enforced state machine and shared activity trail.
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-accent-text uppercase tracking-wider">Explainable priority</p>
            <h2 className="text-base font-semibold text-fg mt-2">Risk-based channel routing</h2>
            <p className="text-sm text-fg-secondary mt-1.5 leading-relaxed">
              Higher-risk cases route to field agents; lower-risk accounts receive digital reminders first.
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-accent-text uppercase tracking-wider">Compliance built in</p>
            <h2 className="text-base font-semibold text-fg mt-2">Quiet hours and audit trail</h2>
            <p className="text-sm text-fg-secondary mt-1.5 leading-relaxed">
              Every state change is logged, contact windows are enforced, and sensitive identifiers are masked.
            </p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 py-24">
        <div className="max-w-xl">
          <p className="text-xs font-medium uppercase tracking-wider text-fg-muted">Workflow</p>
          <h2 className="text-2xl font-semibold tracking-tight text-fg mt-1">How it works</h2>
          <p className="text-sm text-fg-secondary mt-1.5">Five steps from portfolio upload to verified resolution.</p>
        </div>

        <div ref={stepsRef} className="relative mt-12">
          {/* Connected line */}
          <div className="hidden lg:block absolute top-5 left-6 right-6 h-px bg-border" aria-hidden="true">
            <div
              className={cn(
                'h-full bg-accent transition-[width] duration-700 ease-out',
                lineDrawn ? 'w-full' : 'w-0'
              )}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 relative">
            {HOW_IT_WORKS.map((item) => (
              <Card key={item.step}>
                <CardContent className="p-4">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-accent-tint border border-accent-border text-xs font-semibold text-accent-text tabular-nums">
                    {item.step}
                  </span>
                  <h3 className="text-sm font-semibold text-fg mt-3">{item.title}</h3>
                  <p className="text-xs text-fg-secondary mt-1 leading-relaxed">{item.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Two-Sided Truth (highest visual weight) */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-24">
        <div className="rounded-md bg-ink text-ink-fg p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <Badge tone="accent">Two-Sided Truth</Badge>
            <h2
              className="text-2xl sm:text-3xl font-semibold tracking-tight leading-tight"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Every field visit note is verified by the borrower.
            </h2>
            <p className="text-sm text-fg-muted leading-relaxed">
              After an agent saves a visit note, the borrower receives a temporary tokenised link with OTP
              verification. They can confirm the record, correct details, deny the visit, or report cash already paid.
              Any mismatch pauses the case for manager review.
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-md bg-surface text-fg border border-border p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-fg-muted">
                  Borrower Verification
                </span>
                <Badge dot tone="amber">
                  Awaiting response
                </Badge>
              </div>
              <div className="bg-subtle border border-border rounded-sm p-3.5 text-xs text-fg-secondary leading-relaxed">
                “Agent Suresh Patil visited on 30 Nov at 11:20 AM. Recorded outcome: Met borrower, promised{' '}
                <span className="tabular-nums font-medium text-fg">{formatINR(8500)}</span> by 05 Dec.”
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="px-3 py-2.5 rounded-sm border border-success-border bg-success-bg text-success-text text-xs font-medium flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Confirm record
                </div>
                <div className="px-3 py-2.5 rounded-sm border border-border bg-surface text-fg-secondary text-xs font-medium">
                  Correct details
                </div>
                <div className="px-3 py-2.5 rounded-sm border border-border bg-surface text-fg-secondary text-xs font-medium">
                  Deny visit
                </div>
                <div className="px-3 py-2.5 rounded-sm border border-border bg-surface text-fg-secondary text-xs font-medium">
                  I paid cash
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Portals overview */}
      <section id="portals" className="max-w-6xl mx-auto px-4 sm:px-6 pb-24">
        <div className="max-w-xl">
          <p className="text-xs font-medium uppercase tracking-wider text-fg-muted">Architecture</p>
          <h2 className="text-2xl font-semibold tracking-tight text-fg mt-1">Role-based portals</h2>
          <p className="text-sm text-fg-secondary mt-1.5">Four focused views reading and writing the same case record.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-10">
          {PORTALS.map((portal) => {
            const Icon = portal.icon;
            return (
              <Card key={portal.title}>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="h-9 w-9 rounded-md bg-subtle border border-border flex items-center justify-center text-fg-muted">
                      <Icon className="h-4 w-4" strokeWidth={1.75} />
                    </div>
                    <Badge tone="neutral">{portal.tag}</Badge>
                  </div>
                  <h3 className="text-sm font-semibold text-fg">{portal.title}</h3>
                  <p className="text-xs text-fg-secondary mt-1.5 leading-relaxed">{portal.desc}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </PublicShell>
  );
}
