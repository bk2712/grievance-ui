import { type ReactElement } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { XCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

/**
 * Landing page when the user clicks "Cancel" on the Stripe-hosted checkout.
 * Stripe sends the browser to /payment/cancel?gid=<grievanceId>.
 */
export default function PaymentCancelPage(): ReactElement {
  const [params] = useSearchParams();
  const grievanceId = params.get('gid') ?? '';

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <XCircle className="h-8 w-8" aria-hidden />
          </div>
          <CardTitle>Payment cancelled</CardTitle>
          <CardDescription>
            Your grievance is still saved. You can complete the processing-fee payment any time from the grievance detail page.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {grievanceId ? (
            <Button asChild className="w-full">
              <Link to={`/citizen/grievances/${grievanceId}`}>Back to grievance</Link>
            </Button>
          ) : null}
          <Button asChild variant="outline" className="w-full">
            <Link to="/citizen/dashboard">Back to dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
