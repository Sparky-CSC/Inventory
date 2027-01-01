import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, Info, Loader2, Send } from 'lucide-react';
import { getPublicAppInfo } from '@/api/appInfo';
import { JOIN_DOMAIN, isJoinEmail, submitJoinRequest } from '@/api/joinRequests';
import { PublicBrand } from '@/components/shared/Brand';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/lib/AuthContext';
import { YEARS } from '@/lib/years';

const NO_YEAR = 'none';

// What the person is told after sending, by the database's answer.
const OUTCOMES = {
  sent: ['Request sent', 'An administrator will look at it and email you a link to create your account.'],
  updated: ['Request updated', 'You had already asked to join, so your request now has these details. An administrator will email you.'],
  already_member: ['You already have an account', 'Sign in with this email address. If you forgot your password, ask an administrator.'],
  already_invited: ['You are already approved', 'Choose “I have an invitation” on the sign-in page and create your account with this email address.'],
  closed: ['Not taking requests right now', 'Ask an administrator to invite you.'],
  busy: ['Too many requests right now', 'Please try again in an hour, or ask an administrator to invite you.'],
};

/** The page the "Scan to join" QR code opens. Nobody needs an account to see it. */
export default function Join() {
  const { isAuthenticated } = useAuth();
  const [appInfo, setAppInfo] = useState({});
  const [form, setForm] = useState({ email: '', first_name: '', last_name: '', year_in_school: NO_YEAR, note: '' });
  const [errors, setErrors] = useState({});
  const [isSending, setIsSending] = useState(false);
  const [outcome, setOutcome] = useState('');

  useEffect(() => {
    getPublicAppInfo().then((info) => setAppInfo(info || {}));
  }, []);

  const change = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const send = async (event) => {
    event.preventDefault();
    const found = {};
    if (!isJoinEmail(form.email)) found.email = `Please use your @${JOIN_DOMAIN} address.`;
    if (!form.first_name.trim()) found.first_name = 'Enter your first name.';
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById(`join-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    setIsSending(true);
    try {
      setOutcome(await submitJoinRequest({ ...form, year_in_school: form.year_in_school === NO_YEAR ? '' : form.year_in_school }));
    } catch (err) {
      setErrors({ form: err?.message || 'Your request could not be sent. Please try again.' });
    } finally {
      setIsSending(false);
    }
  };

  const field = (key, label, props = {}) => (
    <div className="space-y-1.5">
      <Label htmlFor={`join-${key}`}>{label}{props.required && <span className="text-error-ink"> *</span>}</Label>
      <Input
        id={`join-${key}`}
        value={form[key]}
        onChange={change(key)}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `join-${key}-error` : undefined}
        className="bg-base-100 h-11"
        {...props}
      />
      {errors[key] && <p id={`join-${key}-error`} className="text-sm text-error-ink">{errors[key]}</p>}
    </div>
  );

  const [heading, message] = OUTCOMES[outcome] || (outcome ? OUTCOMES.sent : []);
  const OutcomeIcon = ['sent', 'updated'].includes(outcome) ? CheckCircle : Info;

  return (
    <div className="min-h-screen w-full flex justify-center bg-base-200 px-4 py-10">
      <div className="w-full max-w-md">
        <PublicBrand appInfo={appInfo} title={appInfo.appName || 'Theatre Inventory'} />
        <div className="rounded-2xl border border-base-300 bg-base-100 p-6 sm:p-8 shadow-lg">
          {outcome ? (
            <div role="status" className="space-y-3 text-center">
              <OutcomeIcon className="mx-auto h-10 w-10 text-primary" aria-hidden="true" />
              <h2 className="text-xl font-semibold">{heading}</h2>
              <p className="text-base-content/80">{message}</p>
              <Button asChild variant="outline"><Link to="/">Go to sign in</Link></Button>
            </div>
          ) : isAuthenticated ? (
            <div className="space-y-3 text-center">
              <h2 className="text-xl font-semibold">You are already signed in</h2>
              <p className="text-base-content/80">This page is for people who don&apos;t have an account yet.</p>
              <Button asChild><Link to="/">Open the inventory</Link></Button>
            </div>
          ) : (
            <form onSubmit={send} className="space-y-4" noValidate>
              <div>
                <h2 className="text-xl font-semibold">Ask to join</h2>
                <p className="mt-1 text-sm text-base-content/70">
                  Fill this in and an administrator will approve your account. You need a Culver-Stockton
                  (<strong>@{JOIN_DOMAIN}</strong>) email address.
                </p>
              </div>
              {field('email', 'College email', { type: 'email', inputMode: 'email', autoComplete: 'email', placeholder: `yourname@${JOIN_DOMAIN}`, required: true })}
              <div className="grid grid-cols-2 gap-3">
                {field('first_name', 'First name', { autoComplete: 'given-name', maxLength: 60, required: true })}
                {field('last_name', 'Last name', { autoComplete: 'family-name', maxLength: 60 })}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="join-year">Year in school (optional)</Label>
                <Select value={form.year_in_school} onValueChange={(year_in_school) => setForm((prev) => ({ ...prev, year_in_school }))}>
                  <SelectTrigger id="join-year" className="h-11 bg-base-100"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_YEAR}>Prefer not to say</SelectItem>
                    {YEARS.map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="join-note">Anything the administrator should know? (optional)</Label>
                <Textarea id="join-note" rows={2} maxLength={500} value={form.note} onChange={change('note')} placeholder="e.g., Costume crew for the spring show" className="bg-base-100" />
              </div>
              {errors.form && <p role="alert" className="text-sm text-error-ink">{errors.form}</p>}
              <Button type="submit" disabled={isSending} className="w-full h-11">
                {isSending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                Send request
              </Button>
              <p className="text-sm text-base-content/70">
                Already have an account? <Link to="/" className="text-primary underline">Sign in</Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
