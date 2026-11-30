import { useState } from 'react';
import { PublicShell } from '../../components/layout/PublicShell';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Column,
  Input,
  Modal,
  Table,
  Tabs,
  useToast,
} from '../../components/ui';
import { formatINR } from '../../lib/format';

const NEUTRAL_SWATCHES = [
  { token: '--color-app', hex: '#F8F8F6', label: 'App Canvas' },
  { token: '--color-surface', hex: '#FFFFFF', label: 'Surface' },
  { token: '--color-subtle', hex: '#F2F1EE', label: 'Subtle Fill' },
  { token: '--color-border', hex: '#E5E3DE', label: 'Border' },
  { token: '--color-border-strong', hex: '#CFCBC2', label: 'Strong Border' },
  { token: '--color-fg', hex: '#18181B', label: 'Primary Text' },
  { token: '--color-fg-secondary', hex: '#52525B', label: 'Secondary Text' },
  { token: '--color-fg-muted', hex: '#71717A', label: 'Muted Text' },
  { token: '--color-ink', hex: '#1C1917', label: 'Deep Ink' },
];

const ACCENT_SWATCHES = [
  { token: '--color-accent', hex: '#C8430A', label: 'Brand Accent' },
  { token: '--color-accent-hover', hex: '#A83606', label: 'Accent Hover' },
  { token: '--color-accent-tint', hex: '#FFF3ED', label: 'Accent Tint' },
  { token: '--color-accent-border', hex: '#F5C6AE', label: 'Accent Border' },
  { token: '--color-accent-text', hex: '#9A3105', label: 'Accent Text' },
];

const SEMANTIC_SWATCHES = [
  { name: 'Success', bg: '#EEF7F2', text: '#166534', dot: '#15803D', tone: 'green' as const },
  { name: 'Warning', bg: '#FEF7EA', text: '#92400E', dot: '#B45309', tone: 'amber' as const },
  { name: 'Danger', bg: '#FDF0F0', text: '#991B1B', dot: '#B91C1C', tone: 'red' as const },
  { name: 'Info', bg: '#EFF5FB', text: '#1E40AF', dot: '#1D4ED8', tone: 'info' as const },
  { name: 'Neutral', bg: '#F2F1EE', text: '#44403C', dot: '#78716C', tone: 'neutral' as const },
];

const CONTRAST_PAIRS = [
  { pair: 'Primary Text (#18181B) on Surface (#FFFFFF)', ratio: '17.5 : 1', status: 'AAA' },
  { pair: 'Secondary Text (#52525B) on App (#F8F8F6)', ratio: '7.1 : 1', status: 'AAA' },
  { pair: 'Muted Text (#71717A) on Surface (#FFFFFF)', ratio: '4.8 : 1', status: 'AA' },
  { pair: 'White (#FFFFFF) on Brand Accent (#C8430A)', ratio: '5.0 : 1', status: 'AA' },
  { pair: 'Accent Text (#9A3105) on Accent Tint (#FFF3ED)', ratio: '7.4 : 1', status: 'AAA' },
];

interface SampleRow {
  id: string;
  account: string;
  amount: number;
  dpd: number;
  status: string;
}

const SAMPLE_ROWS: SampleRow[] = [
  { id: '1', account: 'LN20260001', amount: 125000, dpd: 68, status: 'assigned' },
  { id: '2', account: 'LN20260002', amount: 48500, dpd: 32, status: 'verified' },
  { id: '3', account: 'LN20260003', amount: 89200, dpd: 94, status: 'paused' },
];

export function DesignSystemPage() {
  const { toast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('palette');
  const [selectedId, setSelectedId] = useState('1');

  const columns: Column<SampleRow>[] = [
    { key: 'account', header: 'Account', render: (r) => <span className="font-medium text-fg">{r.account}</span> },
    {
      key: 'amount',
      header: 'Overdue',
      align: 'right',
      render: (r) => <span className="tabular-nums font-medium">{formatINR(r.amount)}</span>,
    },
    { key: 'dpd', header: 'DPD', render: (r) => <span className="tabular-nums">{r.dpd}d</span> },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge dot tone={r.status === 'verified' ? 'green' : r.status === 'paused' ? 'red' : 'accent'}>
          {r.status}
        </Badge>
      ),
    },
  ];

  return (
    <PublicShell>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10 animate-page-in">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-fg-muted">Dev Design System</p>
          <h1 className="text-3xl font-semibold tracking-tight text-fg mt-1">RecoverIQ Visual Tokens</h1>
          <p className="text-sm text-fg-secondary mt-2 max-w-2xl">
            Warm alabaster neutrals paired with a single burnt-terracotta accent (#C8430A) and low-saturation semantic
            tints. Designed for calm, glare-free, long-session legibility across desktop tables, field mobile cards,
            and borrower verification screens.
          </p>
        </div>

        <Tabs
          activeId={activeTab}
          onChange={setActiveTab}
          items={[
            { id: 'palette', label: 'Colour System' },
            { id: 'typography', label: 'Typography' },
            { id: 'components', label: 'Components' },
          ]}
        />

        {activeTab === 'palette' && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Warm Neutrals & Ink</CardTitle>
                <CardDescription>Never pure black on pure white; borders carry hierarchy before shadows.</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {NEUTRAL_SWATCHES.map((s) => (
                  <div key={s.token} className="border border-border rounded-md overflow-hidden bg-surface">
                    <div className="h-12 border-b border-border" style={{ backgroundColor: s.hex }} />
                    <div className="p-2.5">
                      <p className="text-xs font-medium text-fg">{s.label}</p>
                      <p className="text-xs text-fg-muted tabular-nums">{s.hex}</p>
                      <p className="text-xs text-fg-muted truncate">{s.token}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Brand Accent Family (Burnt Terracotta)</CardTitle>
                <CardDescription>
                  Used on at most ~5% of any screen: one primary CTA per view, active navigation bar, and key highlights.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {ACCENT_SWATCHES.map((s) => (
                  <div key={s.token} className="border border-border rounded-md overflow-hidden bg-surface">
                    <div className="h-12 border-b border-border" style={{ backgroundColor: s.hex }} />
                    <div className="p-2.5">
                      <p className="text-xs font-medium text-fg">{s.label}</p>
                      <p className="text-xs text-fg-muted tabular-nums">{s.hex}</p>
                      <p className="text-xs text-fg-muted truncate">{s.token}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Semantic Colours & Contrast Verification</CardTitle>
                <CardDescription>All text pairs meet or exceed WCAG AA (4.5:1).</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex flex-wrap gap-3">
                  {SEMANTIC_SWATCHES.map((s) => (
                    <div key={s.name} className="border border-border rounded-md p-3 min-w-36 space-y-2">
                      <Badge dot tone={s.tone}>
                        {s.name}
                      </Badge>
                      <p className="text-xs text-fg-muted tabular-nums">
                        bg {s.bg} · text {s.text}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="border border-border rounded-md divide-y divide-border">
                  {CONTRAST_PAIRS.map((c) => (
                    <div key={c.pair} className="px-4 py-2.5 flex items-center justify-between text-xs">
                      <span className="text-fg">{c.pair}</span>
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums text-fg-secondary">{c.ratio}</span>
                        <Badge tone="green">{c.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'typography' && (
          <Card>
            <CardHeader>
              <CardTitle>Type Scale & Number Formatting</CardTitle>
              <CardDescription>Inter for UI, Plus Jakarta Sans for landing headlines, tabular-nums for figures.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-5xl font-semibold tracking-tight text-fg">48px Display Heading</p>
              <p className="text-3xl font-semibold tracking-tight text-fg">32px Section Heading</p>
              <p className="text-2xl font-semibold tracking-tight text-fg">24px Page Title</p>
              <p className="text-xl font-semibold text-fg">20px Card Title</p>
              <p className="text-base font-medium text-fg">16px Lead Body</p>
              <p className="text-sm text-fg-secondary">14px Default Body — line-height 1.5 for long working sessions.</p>
              <p className="text-xs text-fg-muted">12px Caption · Tabular INR: <span className="tabular-nums font-medium text-fg">{formatINR(125000)}</span></p>
            </CardContent>
          </Card>
        )}

        {activeTab === 'components' && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Buttons, Inputs & Badges</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex flex-wrap items-center gap-3">
                  <Button variant="primary">Assign to agent</Button>
                  <Button variant="secondary">Export CSV</Button>
                  <Button variant="ghost">Cancel</Button>
                  <Button variant="danger">Deactivate</Button>
                  <Button loading>Saving</Button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
                  <Input label="Account ID" placeholder="LN20260001" hint="Unique loan reference number" />
                  <Input label="Overdue days" defaultValue="abc" error="Enter a valid integer" />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" size="sm" onClick={() => toast('Case assigned to Suresh Patil.', 'success')}>
                    Trigger success toast
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => setModalOpen(true)}>
                    Open modal
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Table with density toggle & row selection</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table
                  columns={columns}
                  data={SAMPLE_ROWS}
                  rowKey={(r) => r.id}
                  selectedRowKey={selectedId}
                  onRowClick={(r) => setSelectedId(r.id)}
                  showDensityToggle
                />
              </CardContent>
            </Card>
          </div>
        )}

        <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Confirm action">
          <div className="space-y-4">
            <p className="text-sm text-fg-secondary">
              Modals use the single overlay shadow token with a subtle 8px slide-in transition.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setModalOpen(false)}>
                Close
              </Button>
              <Button onClick={() => setModalOpen(false)}>Confirm</Button>
            </div>
          </div>
        </Modal>
      </div>
    </PublicShell>
  );
}
