import { useEffect, useState, type ReactElement } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Download, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { paymentApi } from '@/lib/api';

/**
 * Landing page after Stripe redirects back on successful payment.
 *
 * Stripe sends the browser to /payment/success?gid=<grievanceId>. We poll the
 * backend's payment-status endpoint a few times because the Transactions row may
 * be written asynchronously from the webhook — the status may not be true on
 * the very first call.
 */
export default function PaymentSuccessPage(): ReactElement {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const grievanceId = params.get('gid') ?? '';
  const [confirmed, setConfirmed] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!grievanceId) {
      setError('No grievance id in the return URL.');
      return;
    }
    let cancelled = false;
    let attempt = 0;
    const MAX_ATTEMPTS = 5;
    const poll = async () => {
      try {
        const status = await paymentApi.getPaymentStatus(grievanceId);
        if (cancelled) return;
        if (status.paid) {
          setConfirmed(true);
          return;
        }
        if (++attempt < MAX_ATTEMPTS) {
          setTimeout(poll, 1500);
        } else {
          setError('Payment confirmation is taking longer than usual. Check the grievance detail page in a moment.');
        }
      } catch (err) {
        if (!cancelled) setError((err as Error)?.message ?? 'Could not verify payment.');
      }
    };
    poll();
    return () => {
      cancelled = true;
    };
  }, [grievanceId]);

  const downloadReceipt = async () => {
    setDownloading(true);
    try {
      const blob = await paymentApi.downloadReceipt(grievanceId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `receipt-${grievanceId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            {confirmed ? (
              <CheckCircle2 className="h-8 w-8" aria-hidden />
            ) : (
              <Loader2 className="h-8 w-8 animate-spin" aria-hidden />
            )}
          </div>
          <CardTitle>{confirmed ? 'Payment successful' : 'Confirming payment…'}</CardTitle>
          <CardDescription>
            {confirmed
              ? 'Your processing fee has been received. The grievance is officially filed.'
              : 'Waiting for the payment to be recorded on our side. This usually takes a second or two.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {error ? (
            <p className="text-center text-sm text-red-600">{error}</p>
          ) : null}
          {confirmed && grievanceId ? (
            <>
              <Button
                className="w-full"
                variant="outline"
                onClick={downloadReceipt}
                disabled={downloading}
              >
                {downloading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <Download className="mr-2 h-4 w-4" aria-hidden />
                )}
                Download receipt (PDF)
              </Button>
              <Button className="w-full" onClick={() => navigate(`/citizen/grievances/${grievanceId}`)}>
                Back to grievance
              </Button>
            </>
          ) : null}
          <p className="text-center text-xs text-muted-foreground">
            <Link to="/citizen/dashboard" className="underline hover:text-foreground">
              Back to dashboard
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
