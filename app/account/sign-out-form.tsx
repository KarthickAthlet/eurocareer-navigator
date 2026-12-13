'use client';

import { signOut } from '../auth/actions';
import { clearOfflineAccountApplications } from '../offline-cache';

export default function SignOutForm() {
  return (
    <form action={signOut} onSubmit={clearOfflineAccountApplications}>
      <button type="submit">Sign out</button>
    </form>
  );
}
