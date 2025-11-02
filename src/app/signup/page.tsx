import { SignUpForm } from '@/components/auth/signup-form';
import { Logo } from '@/components/icons/logo';
import Link from 'next/link';

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
        <div className="flex flex-col space-y-2 text-center">
            <Link href="/" className="flex items-center gap-2 justify-center">
              <Logo className="h-8 w-8 text-primary" />
              <span className="text-2xl font-headline font-bold text-foreground">
                StyleVault
              </span>
            </Link>
          <h1 className="text-2xl font-semibold tracking-tight">
            Create an account
          </h1>
          <p className="text-sm text-muted-foreground">
            Enter your email below to create your account
          </p>
        </div>
        <SignUpForm />
        <p className="px-8 text-center text-sm text-muted-foreground">
          <Link
            href="/login"
            className="underline underline-offset-4 hover:text-primary"
          >
            Already have an account? Log In
          </Link>
        </p>
      </div>
    </div>
  );
}
