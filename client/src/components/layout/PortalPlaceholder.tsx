import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui';

export function PortalPlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-stone-500">This view is wired in the next build step.</p>
      </CardContent>
    </Card>
  );
}
