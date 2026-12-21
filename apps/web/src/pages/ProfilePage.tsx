import { FormEvent, useEffect, useState } from 'react';
import { apiGet, apiPatch, ApiError } from '../services/api';
import { useApp } from '../context/AppContext';
import { useToast } from '../components/Toast';
import FormField from '../components/FormField';
import DateText from '../components/DateText';
import StatusBadge from '../components/StatusBadge';

export default function ProfilePage() {
  const { user, preferences, exchangeRate, savePreferences, refreshUser } = useApp();
  const { showToast } = useToast();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [profileBanner, setProfileBanner] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [theme, setTheme] = useState(preferences.theme);
  const [pageSize, setPageSize] = useState<number>(preferences.pageSize);
  const [displayCurrency, setDisplayCurrency] = useState(preferences.displayCurrency);
  const [savingPreferences, setSavingPreferences] = useState(false);

  useEffect(() => {
    setTheme(preferences.theme);
    setPageSize(preferences.pageSize);
    setDisplayCurrency(preferences.displayCurrency);
  }, [preferences]);

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    setProfileBanner(null);
    const errors: Record<string, string> = {};
    if (name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
    if (!email.trim() || !email.includes('@')) errors.email = 'Enter a valid email address';
    if (newPassword && newPassword.length < 6) errors.newPassword = 'New password must be at least 6 characters';
    if (newPassword && !currentPassword) errors.currentPassword = 'Enter your current password to set a new one';
    setProfileErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setSavingProfile(true);
    try {
      await apiPatch('/profile', {
        name: name.trim(),
        email: email.trim(),
        currentPassword: newPassword ? currentPassword : undefined,
        newPassword: newPassword || undefined,
      });
      await refreshUser();
      setCurrentPassword('');
      setNewPassword('');
      showToast('Profile saved');
    } catch (err) {
      if (err instanceof ApiError) {
        setProfileBanner(err.message);
        if (err.fields) setProfileErrors(err.fields);
      } else setProfileBanner('Could not save the profile');
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePrefs(event: FormEvent) {
    event.preventDefault();
    setSavingPreferences(true);
    try {
      await savePreferences({ theme, pageSize: pageSize as 10 | 20 | 50, displayCurrency });
      showToast('Preferences saved');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not save preferences', 'error');
    } finally {
      setSavingPreferences(false);
    }
  }

  return (
    <div className='stack'>
      <section className='panel'>
        <div className='panel-head'>
          <h2>Profile</h2>
          {user && <StatusBadge status={user.role} />}
        </div>
        {profileBanner && (
          <div className='alert alert-error' role='alert'>
            {profileBanner}
          </div>
        )}
        <form onSubmit={saveProfile} className='form-grid' noValidate>
          <FormField label='Name' htmlFor='profileName' error={profileErrors.name} required>
            <input id='profileName' value={name} onChange={(event) => setName(event.target.value)} />
          </FormField>
          <FormField label='Email' htmlFor='profileEmail' error={profileErrors.email} required>
            <input id='profileEmail' type='email' value={email} onChange={(event) => setEmail(event.target.value)} />
          </FormField>
          <FormField label='Current password' htmlFor='profileCurrent' error={profileErrors.currentPassword} hint='Needed only when changing your password.'>
            <input id='profileCurrent' type='password' value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} autoComplete='current-password' />
          </FormField>
          <FormField label='New password' htmlFor='profileNew' error={profileErrors.newPassword}>
            <input id='profileNew' type='password' value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete='new-password' />
          </FormField>
          <div className='form-actions form-field-wide'>
            <button type='submit' className='btn btn-primary' disabled={savingProfile}>
              {savingProfile ? 'Saving…' : 'Save profile'}
            </button>
          </div>
        </form>
      </section>

      <section className='panel'>
        <div className='panel-head'>
          <h2>Preferences</h2>
        </div>
        <form onSubmit={savePrefs} className='form-grid'>
          <FormField label='Theme' htmlFor='prefTheme'>
            <select id='prefTheme' value={theme} onChange={(event) => setTheme(event.target.value as 'light' | 'dark')}>
              <option value='light'>Light</option>
              <option value='dark'>Dark</option>
            </select>
          </FormField>
          <FormField label='Rows per page' htmlFor='prefPageSize'>
            <select id='prefPageSize' value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))}>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </FormField>
          <FormField label='Display currency' htmlFor='prefCurrency' hint='Second currency shows USD totals converted with the saved exchange rate.'>
            <select id='prefCurrency' value={displayCurrency} onChange={(event) => setDisplayCurrency(event.target.value as 'base' | 'second')}>
              <option value='base'>Base currency (USD)</option>
              <option value='second'>Second currency (ILS)</option>
            </select>
          </FormField>
          <div className='form-actions form-field-wide'>
            <button type='submit' className='btn btn-primary' disabled={savingPreferences}>
              {savingPreferences ? 'Saving…' : 'Save preferences'}
            </button>
          </div>
        </form>
        {displayCurrency === 'second' && (
          <div className='alert alert-info'>
            {exchangeRate ? (
              <span>
                Live rate: 1 {exchangeRate.base} = {exchangeRate.rate.toFixed(4)} {exchangeRate.quote} · fetched <DateText value={exchangeRate.fetchedAt} />
                {exchangeRate.stale ? ' · cached fallback rate' : ''}
              </span>
            ) : (
              <span>Exchange rate not loaded yet.</span>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
