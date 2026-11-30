import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, FileSpreadsheet, MapPin, ShieldCheck, Users } from 'lucide-react';
import { PublicShell } from '../../components/layout/PublicShell';
import { Badge, Card, CardContent } from '../../components/ui';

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
  return (
    <PublicShell>
      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-20">
        <div className="max-w-2xl">
          <Badge tone="accent" className="mb-4">
            Unified Loan Recovery Platform
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-semibold text-stone-900 tracking-tight leading-tight">
            One case per overdue account. Shared from field visit to final settlement.
          </h1>
          <p className="text-base text-stone-600 mt-4 leading-relaxed">
            RecoverIQ replaces disconnected spreadsheets with a single auditable record across agents, managers,
            executives, and borrowers.
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-8">
            <Link
              to="/login"
              className="h-11 px-5 rounded-lg bg-[#EA580C] text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-[#C2410C] transition-colors duration-150"
            >
              <span>Sign in</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/signup"
              className="h-11 px-5 rounded-lg bg-white border border-[#E7E5E4] text-stone-800 text-sm font-medium inline-flex items-center hover:bg-stone-50 hover:border-stone-300 transition-colors duration-150"
            >
              Request access
            </Link>
          </div>
        </div>
      </section>

      {/* Problem strip */}
      <section id="product" className="border-y border-[#E7E5E4] bg-white py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <p className="text-xs font-medium text-[#EA580C] uppercase tracking-wider">No duplicate chasing</p>
            <h2 className="text-sm font-semibold text-stone-900 mt-1.5">One persistent case record</h2>
            <p className="text-xs text-stone-600 mt-1 leading-relaxed">
              Every account ID maps to one case with a single status machine and shared timeline.
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#EA580C] uppercase tracking-wider">Explainable priority</p>
            <h2 className="text-sm font-semibold text-stone-900 mt-1.5">Risk-based channel routing</h2>
            <p className="text-xs text-stone-600 mt-1 leading-relaxed">
              Higher-risk cases route to field agents; lower-risk accounts receive digital reminders first.
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#EA580C] uppercase tracking-wider">Compliance built in</p>
            <h2 className="text-sm font-semibold text-stone-900 mt-1.5">Quiet hours and audit trail</h2>
            <p className="text-xs text-stone-600 mt-1 leading-relaxed">
              Every state change is logged, contact windows are enforced, and sensitive identifiers are masked.
            </p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <h2 className="text-lg font-semibold text-stone-900">How it works</h2>
        <p className="text-sm text-stone-600 mt-1">Five steps from portfolio upload to verified resolution.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mt-8">
          {HOW_IT_WORKS.map((item) => (
            <Card key={item.step}>
              <CardContent className="p-4">
                <span className="text-xs font-semibold text-[#EA580C]">{item.step}</span>
                <h3 className="text-sm font-semibold text-stone-900 mt-2">{item.title}</h3>
                <p className="text-xs text-stone-600 mt-1 leading-relaxed">{item.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Two-Sided Truth */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
        <Card className="bg-white">
          <CardContent className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <Badge tone="neutral">Two-Sided Truth</Badge>
              <h2 className="text-xl font-semibold text-stone-900 mt-3">
                Every field visit note is verified by the borrower.
              </h2>
              <p className="text-sm text-stone-600 mt-2 leading-relaxed">
                After an agent saves a visit note, the borrower receives a temporary tokenised link with OTP
                verification. They can confirm the record, correct details, deny the visit, or report cash already
                paid. Any mismatch pauses the case for manager review.
              </p>
            </div>
            <div className="border border-[#E7E5E4] rounded-lg bg-[#FAFAF9] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-stone-500">Borrower Verification Preview</span>
                <Badge tone="amber">Awaiting response</Badge>
              </div>
              <div className="bg-white border border-[#E7E5E4] rounded-lg p-3.5 text-xs text-stone-700 leading-relaxed">
                “Agent Suresh Patil visited on 30 Nov at 11:20 AM. Recorded outcome: Met borrower, promised ₹8,500 by
                05 Dec.”
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="px-3 py-2 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-medium flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Confirm record
                </div>
                <div className="px-3 py-2 rounded-lg border border-[#E7E5E4] bg-white text-stone-700 text-xs font-medium">
                  Correct details
                </div>
                <div className="px-3 py-2 rounded-lg border border-[#E7E5E4] bg-white text-stone-700 text-xs font-medium">
                  Deny visit
                </div>
                <div className="px-3 py-2 rounded-lg border border-[#E7E5E4] bg-white text-stone-700 text-xs font-medium">
                  I paid cash
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Portals overview */}
      <section id="portals" className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
        <h2 className="text-lg font-semibold text-stone-900">Role-based portals</h2>
        <p className="text-sm text-stone-600 mt-1">Four focused views reading and writing the same case record.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
          {PORTALS.map((portal) => {
            const Icon = portal.icon;
            return (
              <Card key={portal.title}>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="h-8 w-8 rounded-lg bg-stone-100 border border-[#E7E5E4] flex items-center justify-center text-stone-700">
                      <Icon className="h-4 w-4" />
                    </div>
                    <Badge tone="neutral">{portal.tag}</Badge>
                  </div>
                  <h3 className="text-sm font-semibold text-stone-900">{portal.title}</h3>
                  <p className="text-xs text-stone-600 mt-1.5 leading-relaxed">{portal.desc}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </PublicShell>
  );
}
