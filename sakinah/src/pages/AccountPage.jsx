import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useLocale } from '@/i18n/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field, FormError, FormNotice } from '@/components/ui/Field';
import { LoadingState } from '@/components/ui/StateMessage';
import { errorMessage } from '@/lib/errorMessage';

/**
 * The reader's own account.
 *
 * Two things live here: the name shown across the app, and the password. Both
 * need the current password to be worth anything, so the password form asks for
 * it and the name form does not: a name is not a credential.
 */
export default function AccountPage() {
  const { t } = useLocale();
  const { user, ready, configured, updateProfile, changePassword, signOut } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [nameError, setNameError] = useState('');
  const [nameSaved, setNameSaved] = useState(false);
  const [savingName, setSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user?.fullName) setFullName(user.fullName);
  }, [user?.fullName]);

  useEffect(() => {
    if (configured && ready && !user) navigate('/signin?next=/account', { replace: true });
  }, [configured, ready, user, navigate]);

  if (!configured) {
    return (
      <div className="container-page py-16">
        <FormNotice>{t('auth.notConnected')}</FormNotice>
      </div>
    );
  }

  if (!ready || !user) {
    return (
      <div className="container-page py-16">
        <LoadingState rows={3} />
      </div>
    );
  }

  const saveName = async (event) => {
    event.preventDefault();
    if (fullName.trim().length < 2) {
      setNameError(t('account.nameTooShort'));
      return;
    }
    setSavingName(true);
    setNameError('');
    setNameSaved(false);
    try {
      await updateProfile({ fullName: fullName.trim() });
      setNameSaved(true);
    } catch (problem) {
      setNameError(errorMessage(problem, t));
    } finally {
      setSavingName(false);
    }
  };

  const savePassword = async (event) => {
    event.preventDefault();
    setPasswordSaved(false);
    if (newPassword !== confirmPassword) {
      setPasswordError(t('account.mismatch'));
      return;
    }
    setSavingPassword(true);
    setPasswordError('');
    try {
      await changePassword({ currentPassword, newPassword });
      setPasswordSaved(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (problem) {
      setPasswordError(errorMessage(problem, t));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="container-page py-14">
      <header className="max-w-2xl">
        <p className="text-eyebrow font-semibold uppercase tracking-[0.18em] text-gold">{t('account.eyebrow')}</p>
        <h1 className="mt-3 font-display text-3xl text-ink">{t('account.title')}</h1>
        <p className="mt-3 text-[0.9rem] leading-relaxed text-ink-2">{t('account.subtitle')}</p>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-display text-xl text-ink">{t('account.profile')}</h2>
          <form onSubmit={saveName} className="mt-4 space-y-4" noValidate>
            <Field
              id="fullName"
              label={t('account.name')}
              value={fullName}
              onChange={(value) => { setFullName(value); setNameSaved(false); }}
              autoComplete="name"
              hint={t('account.nameHint')}
              error={nameError}
            />
            <div>
              <p className="text-[0.78rem] font-medium text-ink-2">{t('account.email')}</p>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-[0.9rem] text-ink">
                <span dir="ltr">{user.email}</span>
                <span className="rounded-full border border-line px-2 py-0.5 text-[0.68rem] text-ink-3">
                  {user.emailVerified ? t('account.verified') : t('account.unverified')}
                </span>
              </p>
            </div>
            {nameSaved ? <FormNotice>{t('account.saved')}</FormNotice> : null}
            <Button type="submit" variant="primary" size="md" disabled={savingName}>
              {savingName ? t('auth.working') : t('account.save')}
            </Button>
          </form>
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-xl text-ink">{t('account.password')}</h2>
          <p className="mt-2 text-[0.82rem] leading-relaxed text-ink-2">{t('account.passwordHint')}</p>
          <form onSubmit={savePassword} className="mt-4 space-y-4" noValidate>
            <Field
              id="currentPassword"
              label={t('account.currentPassword')}
              type="password"
              value={currentPassword}
              onChange={setCurrentPassword}
              autoComplete="current-password"
              dir="ltr"
            />
            <Field
              id="newPassword"
              label={t('account.newPassword')}
              type="password"
              value={newPassword}
              onChange={setNewPassword}
              autoComplete="new-password"
              dir="ltr"
            />
            <Field
              id="confirmPassword"
              label={t('account.confirmPassword')}
              type="password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              autoComplete="new-password"
              dir="ltr"
            />
            <FormError>{passwordError}</FormError>
            {passwordSaved ? <FormNotice>{t('account.passwordChanged')}</FormNotice> : null}
            <Button type="submit" variant="primary" size="md" disabled={savingPassword}>
              {savingPassword ? t('auth.working') : t('account.changePassword')}
            </Button>
          </form>
        </Card>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-4 text-[0.85rem]">
        <Link to="/favourites" className="text-gold hover:underline">{t('account.favourites')}</Link>
        <button
          type="button"
          className="text-ink-3 hover:text-ink"
          onClick={async () => { await signOut(); navigate('/', { replace: true }); }}
        >
          {t('auth.signOut')}
        </button>
      </div>
    </div>
  );
}
