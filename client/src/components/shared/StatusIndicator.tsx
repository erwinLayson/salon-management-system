import { AlertCircle, CheckCircle2, LoaderCircle } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';

interface StatusIndicatorProps {
  state: 'loading' | 'healthy' | 'error';
  label: string;
}

export function StatusIndicator({ state, label }: StatusIndicatorProps) {
  if (state === 'loading') {
    return (
      <Badge variant="warning">
        <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        <span>{label}</span>
      </Badge>
    );
  }

  if (state === 'healthy') {
    return (
      <Badge variant="success">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{label}</span>
      </Badge>
    );
  }

  return (
    <Badge variant="danger">
      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{label}</span>
    </Badge>
  );
}
