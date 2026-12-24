import Link from 'next/link';
import { Suspense } from 'react';
import { buttonVariants } from '@/components/ui/button-variants';
import { getUser } from '@/features/auth/user';
import { appName } from '@/lib/app';

function SignedOutLinks() {
  return (
    <div className="flex gap-3">
      <Link href="/sign-up" className={buttonVariants({ size: 'lg' })}>
        Create account
      </Link>
      <Link href="/sign-in" className={buttonVariants({ size: 'lg', variant: 'outline' })}>
        Sign in
      </Link>
    </div>
  );
}

async function HomeLinks() {
  if (!(await getUser())) return <SignedOutLinks />;
  return (
    <Link href="/notes" className={buttonVariants({ size: 'lg' })}>
      Open your notes
    </Link>
  );
}

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-6 px-4 py-16">
      <h1 className="text-4xl font-semibold tracking-tight">{appName}</h1>
      <p className="text-lg text-muted-foreground">Write notes and find them again.</p>
      <Suspense fallback={<SignedOutLinks />}>
        <HomeLinks />
      </Suspense>
    </main>
  );
}
