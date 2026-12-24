import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeading } from '@/components/page-heading';
import { ChangePasswordForm } from '@/features/auth/components';
import { requireUser } from '@/features/auth/user';

export const metadata: Metadata = { title: 'Settings' };

async function Account() {
  const user = await requireUser();
  return <p>{`Signed in as ${user.name} (${user.email})`}</p>;
}

export default function SettingsPage() {
  return (
    <>
      <PageHeading>Settings</PageHeading>
      <Suspense fallback={<p role="status">Loading your account…</p>}>
        <Account />
      </Suspense>
      <section aria-labelledby="password-heading" className="max-w-sm space-y-5">
        <h2 id="password-heading" className="text-lg font-semibold">
          Change your password
        </h2>
        <ChangePasswordForm />
      </section>
    </>
  );
}
