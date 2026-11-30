import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Upload } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  useToast,
} from '../../components/ui';
import { apiFetch } from '../../lib/api';

interface PreviewResponse {
  totalRows: number;
  headers: string[];
  missingColumns: string[];
  previewRows: Array<Record<string, string>>;
  validCount: number;
  errorCount: number;
  errors: Array<{ row: number; account_id: string; reason: string }>;
}

export function CsvUploadPage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewResponse | null>(null);

  useEffect(() => {
    document.title = 'Upload CSV — RecoverIQ';
  }, []);

  const previewMutation = useMutation({
    mutationFn: async (selectedFile: File) => {
      const formData = new FormData();
      formData.append('file', selectedFile);
      return apiFetch<PreviewResponse>('/cases/upload/preview', {
        method: 'POST',
        body: formData,
      });
    },
    onSuccess: (res) => {
      setPreview(res);
    },
    onError: (err) => {
      toast(err instanceof Error ? err.message : 'Unable to parse CSV', 'error');
    },
  });

  const confirmMutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('Select a CSV file first');
      const formData = new FormData();
      formData.append('file', file);
      return apiFetch<{ importedCount: number; rejectedCount: number }>('/cases/upload/confirm', {
        method: 'POST',
        body: formData,
      });
    },
    onSuccess: (res) => {
      toast(`Imported ${res.importedCount} new case(s).`, 'success');
      queryClient.invalidateQueries({ queryKey: ['cases'] });
      navigate('/l1/cases');
    },
    onError: (err) => {
      toast(err instanceof Error ? err.message : 'Import failed', 'error');
    },
  });

  const handleFile = (selected: File | null) => {
    if (!selected) return;
    setFile(selected);
    setPreview(null);
    previewMutation.mutate(selected);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-fg">Upload overdue accounts</h1>
        <p className="text-xs text-fg-secondary mt-0.5">
          Import CSV files. Duplicate account IDs are rejected automatically so every account stays one case.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Select CSV file</CardTitle>
          <CardDescription>
            Required columns: account_id, borrower_name, phone, address, pincode, loan_type, principal_amount,
            overdue_amount, days_overdue, missed_emis. Sample file available at /docs/sample_cases.csv.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFile(e.dataTransfer.files?.[0] || null);
            }}
            className="flex flex-col items-center justify-center border border-dashed border-border-strong rounded-md bg-subtle p-8 cursor-pointer hover:border-accent transition-colors duration-150"
          >
            <Upload className="h-6 w-6 text-fg-muted mb-2" strokeWidth={1.75} />
            <span className="text-sm font-medium text-fg">
              {file ? file.name : 'Drop CSV here or click to browse'}
            </span>
            <span className="text-xs text-fg-muted mt-1">Max file size 2 MB</span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0] || null)}
            />
          </label>
        </CardContent>
      </Card>

      {preview && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle>Validation report</CardTitle>
              <CardDescription className="tabular-nums">
                {preview.totalRows} row(s) scanned · Previewing first {preview.previewRows.length}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge dot tone="green" className="tabular-nums">
                <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} />
                {preview.validCount} valid
              </Badge>
              {preview.errorCount > 0 && (
                <Badge dot tone="red" className="tabular-nums">
                  <AlertCircle className="h-3 w-3" strokeWidth={1.75} />
                  {preview.errorCount} rejected
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {preview.missingColumns.length > 0 && (
              <div className="p-3 rounded-sm bg-danger-bg border border-danger-border text-xs text-danger-text">
                Missing required columns: {preview.missingColumns.join(', ')}
              </div>
            )}

            {preview.errors.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium uppercase tracking-wider text-fg-muted">Rejected rows</p>
                <div className="border border-border rounded-md divide-y divide-border max-h-44 overflow-y-auto">
                  {preview.errors.map((err, i) => (
                    <div key={i} className="px-3 py-2 text-xs flex items-center justify-between gap-3">
                      <span className="text-fg-secondary tabular-nums">
                        Row {err.row} ({err.account_id})
                      </span>
                      <span className="text-danger-text">{err.reason}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {preview.previewRows.length > 0 && (
              <div className="overflow-x-auto border border-border rounded-md">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-subtle border-b border-border">
                    <tr>
                      {preview.headers.map((h) => (
                        <th key={h} className="px-3 py-2 font-medium uppercase tracking-wider text-fg-muted whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {preview.previewRows.map((row, idx) => (
                      <tr key={idx}>
                        {preview.headers.map((h) => (
                          <td key={h} className="px-3 py-2 text-fg whitespace-nowrap">
                            {row[h]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setFile(null);
                  setPreview(null);
                }}
              >
                Clear
              </Button>
              <Button
                disabled={preview.validCount === 0 || preview.missingColumns.length > 0}
                loading={confirmMutation.isPending}
                onClick={() => confirmMutation.mutate()}
              >
                Confirm import ({preview.validCount})
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
