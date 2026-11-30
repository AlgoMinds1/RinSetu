import { useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui';

export function PortalPlaceholder({ title, description }: { title: string; description: string }) {
  useEffect(() => {
    document.title = `${title} — RecoverIQ`;
  }, [title]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-fg-muted">This view is scheduled for Steps 5–6.</p>
      </CardContent>
    </Card>
  );
}
