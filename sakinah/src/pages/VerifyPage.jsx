import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { AuthCard } from '@/components/auth/AuthCard';
import { Button } from '@/components/ui/Button';
import { Field, FormError, FormNotice } from '@/components/ui/Field';
import { errorMessage } from '@/lib/errorMessage';

export default function VerifyPage() {
  const { t } = useLocale();
  const { verify, resendVerification, configured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const email = searchParams.get('email') ?? '';
  const devCode = location.state?.devCode ?? null;
  // The register screen knows whether the code actually left the server.
  const emailSent = location.state?.emailSent !== false;

  const [code, setCode] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(null);

  const submit = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setErrors({ code: t('auth.codeRule') });
      return;
    }
    setErrors({});
    setBusy(true);
    setError('');
    try {
      await verify({ email, code });
      navigate('/signin?verified=1', { replace: true });
    } catch (problem) {
      setError(errorMessage(problem, t));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setResending(true);
    setError('');
    try {
      const result = await resendVerification({ email });
      setResent({ code: result?.devVerificationCode ?? null });
    } catch (problem) {
      setError(errorMessage(problem, t));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthCard
      eyebrow={t('auth.verifyEyebrow')}
      title={t('auth.verifyTitle')}
      subtitle={t('auth.verifySubtitle', { email })}
      footer={
        <Link to="/signin" className="text-gold hover:underline">
          {t('auth.backToSignIn')}
        </Link>
      }
    >
      {!configured ? <FormNotice>{t('auth.notConnected')}</FormNotice> : null}
      {!emailSent ? <FormError>{t('auth.emailFailed')}</FormError> : null}
      {devCode && emailSent ? <FormNotice>{t('auth.devCode', { code: devCode })}</FormNotice> : null}
      {resent ? (
        <FormNotice>
          <span>{t('auth.codeSent')}</span>{' '}
          {/* the address is its own LTR run, so it does not break mid-token in Arabic */}
          <span dir="ltr" className="inline-block break-all font-medium">{email}</span>
          {resent.code ? <span className="mt-1 block">{t('auth.codeSentDev', { code: resent.code })}</span> : null}
        </FormNotice>
      ) : null}

      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field
          id="code"
          label={t('auth.code')}
          value={code}
          onChange={setCode}
          inputMode="numeric"
          autoComplete="one-time-code"
          dir="ltr"
          placeholder="000000"
          error={errors.code}
        />
        <FormError>{error}</FormError>
        <Button type="submit" variant="primary" size="md" className="w-full" disabled={busy}>
          {busy ? t('auth.working') : t('auth.verify')}
        </Button>
      </form>

      {configured && email ? (
        <div className="mt-4 border-t border-line pt-4">
          <Button variant="ghost" size="sm" onClick={resend} disabled={resending}>
            {resending ? t('auth.working') : t('auth.resendCode')}
          </Button>
        </div>
      ) : null}
    </AuthCard>
  );
}
