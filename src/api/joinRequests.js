// Requests to join, sent from the page the "Scan to join" QR code opens.
// In shared mode the database checks every request itself (see supabase/join-requests.sql).

import { useEffect, useState } from 'react';
import backend from './backends';
import { emitDataChanged, onDataChanged } from './events';

export const JOIN_DOMAIN = 'culver.edu';
export const isJoinEmail = (email) => /^[a-z0-9._%+'-]+@culver\.edu$/i.test(String(email || '').trim());
export const requestName = (request) => [request.first_name, request.last_name].filter(Boolean).join(' ');

/** Resolves to sent, updated, already_member, already_invited, closed or busy. */
export const submitJoinRequest = (request) => backend.submitJoinRequest(request);
/** Newest first. Administrators only. */
export const listJoinRequests = () => backend.listJoinRequests();

export async function decideJoinRequest(id, patch) {
  await backend.updateJoinRequest(id, { ...patch, decided_at: new Date().toISOString() });
  emitDataChanged('JoinRequest', 'update');
}

/** How many people are waiting for an answer (always 0 unless `enabled`). */
export function usePendingJoinRequests(enabled) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!enabled) return undefined;
    let stopped = false;
    const load = () =>
      listJoinRequests()
        .then((list) => !stopped && setCount(list.filter((r) => r.status === 'pending').length))
        .catch(() => {}); // offline: keep the last number
    load();
    const timer = setInterval(load, 5 * 60 * 1000);
    const stopListening = onDataChanged(({ entity }) => entity === 'JoinRequest' && load());
    return () => {
      stopped = true;
      clearInterval(timer);
      stopListening();
    };
  }, [enabled]);
  return enabled ? count : 0;
}
