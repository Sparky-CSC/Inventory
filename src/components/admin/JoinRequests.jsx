import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { add } from 'date-fns';
import { Check, CheckCircle, Copy, Download, Mail, Printer, X } from 'lucide-react';
import { AppSettings } from '@/entities/AppSettings';
import { User } from '@/entities/User';
import { UserInvitation } from '@/entities/UserInvitation';
import { UserRole } from '@/entities/UserRole';
import { USER_ROLE_ID } from '@/api/config';
import { decideJoinRequest, listJoinRequests, requestName } from '@/api/joinRequests';
import { useAppSettings } from '@/components/shared/AppSettingsContext';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { qrCodeDataUrl, qrCodePngDataUrl } from '@/lib/qr';
import { yearLabel } from '@/lib/years';
import { createPageUrl, getAppUrl } from '@/utils';

const DAYS_TO_JOIN = 14;

/** Scan to join: the QR code, and the people waiting for an answer. */
export default function JoinRequests({ inviteLink, onApproved }) {
  const { appSettings, reloadSettings } = useAppSettings();
  const location = useLocation();
  const card = useRef(null);
  const [requests, setRequests] = useState([]);
  const [roles, setRoles] = useState([]);
  const [error, setError] = useState('');
  const [decision, setDecision] = useState(null); // { request, approve, roleId, note, error }
  const [isSaving, setIsSaving] = useState(false);
  const [approved, setApproved] = useState(null);
  const [copied, setCopied] = useState('');
  const joinLink = getAppUrl('Join');
  const isOpen = appSettings.joinRequestsEnabled !== false;

  const load = useCallback(async () => {
    try {
      const [list, roleList] = await Promise.all([listJoinRequests(), UserRole.list()]);
      setRequests(list);
      setRoles(roleList.filter((r) => r.is_active));
      setError('');
    } catch (err) {
      console.error('Error loading join requests:', err);
      setError(err?.message || 'The requests could not be loaded.');
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  // "Review" on the Dashboard jumps straight here.
  useEffect(() => {
    if (new URLSearchParams(location.search).get('tab') === 'join') card.current?.scrollIntoView({ block: 'start' });
  }, [location.search]);

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setTimeout(() => setCopied(''), 2000);
    } catch {
      window.prompt('Copy this link:', text);
    }
  };

  const download = async () => {
    const link = document.createElement('a');
    link.href = await qrCodePngDataUrl(joinLink, 1000);
    link.download = 'scan-to-join.png';
    link.click();
  };

  const toggle = async (joinRequestsEnabled) => {
    try {
      await AppSettings.update(appSettings.id, { joinRequestsEnabled });
      await reloadSettings();
    } catch (err) {
      setError(err?.message || 'The setting could not be changed.');
    }
  };

  const decide = async (event) => {
    event.preventDefault();
    const { request, approve, roleId, note } = decision;
    setIsSaving(true);
    try {
      const me = await User.me();
      let invitation = null;
      if (approve) {
        invitation = await UserInvitation.create({
          email: request.email,
          role_id: roleId,
          role_name: roles.find((r) => r.id === roleId)?.name,
          invited_by: me.email,
          expires_at: add(new Date(), { days: DAYS_TO_JOIN }).toISOString(),
          full_name: requestName(request),
          year_in_school: request.year_in_school || '',
        });
      }
      await decideJoinRequest(request.id, {
        status: approve ? 'approved' : 'denied',
        decided_by: me.email,
        decision_note: note.trim() || null,
        invitation_id: invitation?.id || null,
      });
      setDecision(null);
      if (approve) {
        setApproved(request);
        onApproved?.();
      }
      await load();
    } catch (err) {
      console.error('Error answering join request:', err);
      setDecision((prev) => ({ ...prev, error: err?.message || 'Your answer could not be saved.' }));
    } finally {
      setIsSaving(false);
    }
  };

  const approvedLink = approved && inviteLink(approved.email, requestName(approved));
  const approvedEmail = approved &&
    `mailto:${encodeURIComponent(approved.email)}?subject=${encodeURIComponent(`Your ${appSettings.appName.trim()} account`)}&body=${encodeURIComponent(
      `Hi ${approved.first_name},\n\nYour request to join ${appSettings.appName.trim()} is approved. Open this link and create your account with this email address (${approved.email}):\n${approvedLink}\n\nThe link works for ${DAYS_TO_JOIN} days.\n\nThank you.`
    )}`;
  const pending = requests.filter((r) => r.status === 'pending');
  const answered = requests.filter((r) => r.status !== 'pending').slice(0, 20);

  return (
    <Card ref={card} className="bg-base-200/50 shadow-md">
      <CardHeader>
        <CardTitle>Scan to join</CardTitle>
        <CardDescription>
          People scan this code to ask for an account with their culver.edu email. Nobody gets in until you approve them.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <img src={qrCodeDataUrl(joinLink)} alt="QR code for the page to ask for an account" className={`h-40 w-40 self-center rounded-lg border border-base-300 ${isOpen ? '' : 'opacity-30'}`} />
          <div className="min-w-0 space-y-3">
            <div className="flex items-center gap-2">
              <Switch id="join-open" checked={isOpen} onCheckedChange={toggle} />
              <Label htmlFor="join-open">{isOpen ? 'Taking requests' : 'Not taking requests'}</Label>
            </div>
            <p className="break-all text-sm text-base-content/70">{joinLink}</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => copy(joinLink)}>
                <Copy className="w-4 h-4 mr-2" /> {copied === joinLink ? 'Copied' : 'Copy link'}
              </Button>
              <Button size="sm" variant="outline" onClick={download}><Download className="w-4 h-4 mr-2" /> Download code</Button>
              <Button size="sm" variant="outline" asChild>
                <Link to={createPageUrl('PrintJoinSign')}><Printer className="w-4 h-4 mr-2" /> Print a sign</Link>
              </Button>
            </div>
          </div>
        </div>

        {approved && (
          <Alert className="border-success/40 bg-success/10">
            <CheckCircle className="h-4 w-4 text-success" />
            <AlertDescription className="space-y-3 text-base-content">
              <p><strong>{requestName(approved)}</strong> is approved. Send them the link to create their account:</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" asChild><a href={approvedEmail}><Mail className="w-4 h-4 mr-2" /> Email them</a></Button>
                <Button size="sm" variant="outline" onClick={() => copy(approvedLink)}>
                  <Copy className="w-4 h-4 mr-2" /> {copied === approvedLink ? 'Copied' : 'Copy their link'}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setApproved(null)}>Done</Button>
              </div>
            </AlertDescription>
          </Alert>
        )}

        <section>
          <h3 className="mb-2 font-semibold">Waiting for an answer ({pending.length})</h3>
          {pending.length === 0 && <p className="text-sm text-base-content/70">Nobody is waiting.</p>}
          <ul className="space-y-3">
            {pending.map((request) => (
              <li key={request.id} className="flex flex-col gap-3 rounded-lg bg-base-100 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="font-medium">{requestName(request)}</p>
                  <p className="break-all text-sm text-base-content/70">{request.email}</p>
                  <p className="text-sm text-base-content/70">
                    {[yearLabel(request.year_in_school), `Asked ${new Date(request.created_at).toLocaleDateString()}`].filter(Boolean).join(', ')}
                  </p>
                  {request.note && <p className="mt-1 break-words text-sm">{request.note}</p>}
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button size="sm" aria-label={`Approve ${requestName(request)}`} onClick={() => setDecision({ request, approve: true, roleId: USER_ROLE_ID, note: '' })}>
                    <Check className="w-4 h-4 mr-2" /> Approve
                  </Button>
                  <Button size="sm" variant="outline" aria-label={`Deny ${requestName(request)}`} onClick={() => setDecision({ request, approve: false, note: '' })}>
                    <X className="w-4 h-4 mr-2" /> Deny
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {answered.length > 0 && (
          <details>
            <summary className="cursor-pointer text-sm font-medium">Recently answered</summary>
            <ul className="mt-2 space-y-1 text-sm">
              {answered.map((r) => (
                <li key={r.id} className="break-words">
                  {requestName(r)} ({r.email}): {r.status}{r.decided_by ? ` by ${r.decided_by}` : ''}{r.decision_note ? `. ${r.decision_note}` : ''}
                </li>
              ))}
            </ul>
          </details>
        )}
      </CardContent>

      <Dialog open={Boolean(decision)} onOpenChange={(open) => !open && setDecision(null)}>
        <DialogContent>
          {decision && (
            <form onSubmit={decide} className="space-y-4">
              <DialogHeader>
                <DialogTitle>{decision.approve ? 'Approve' : 'Deny'} {requestName(decision.request)}?</DialogTitle>
                <DialogDescription>
                  {decision.approve
                    ? `They get ${DAYS_TO_JOIN} days to create their account. You send them the link next.`
                    : 'They are not told. They can ask again later.'}
                </DialogDescription>
              </DialogHeader>
              {decision.approve ? (
                <div className="space-y-2">
                  <Label htmlFor="join-role">Role</Label>
                  <Select value={decision.roleId} onValueChange={(roleId) => setDecision({ ...decision, roleId })}>
                    <SelectTrigger id="join-role"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {roles.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="join-decision-note">Note for administrators (optional)</Label>
                  <Textarea id="join-decision-note" rows={2} value={decision.note} onChange={(e) => setDecision({ ...decision, note: e.target.value })} />
                </div>
              )}
              {decision.error && <p role="alert" className="text-sm text-error-ink">{decision.error}</p>}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setDecision(null)}>Cancel</Button>
                <Button type="submit" variant={decision.approve ? 'default' : 'destructive'} disabled={isSaving}>
                  {decision.approve ? 'Approve' : 'Deny'}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
