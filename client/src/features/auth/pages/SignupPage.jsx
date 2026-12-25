import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AuthSwitch from '../components/AuthSwitch.jsx';
import FormArt from '../components/FormArt.jsx';
import GoogleButton from '../components/GoogleButton.jsx';
import SignupCode from '../components/SignupCode.jsx';
import { SignupForm } from '../components/SignupForm.jsx';
import { usePendingSignup } from '../hooks.js';

/** The form, and after it the code from the email. */
export default function SignupPage() {
  const { search } = useLocation();
  const { data: pending } = usePendingSignup();
  const [draft, setDraft] = useState();

  if (pending?.email) return <SignupCode email={pending.email} emailSent={pending.emailSent} />;

  return (
    <>
      <FormArt name="signup" />
      <h2 className="font-display text-[40px] leading-[1.05] font-semibold tracking-[-0.02em]">
        Create your account
      </h2>
      <p className="mt-2 mb-7 text-[15px] text-[#5c667a]">
        Start splitting with your flatmates and trip crew. It takes a minute.
      </p>
      <AuthSwitch mode="signup" />
      <GoogleButton from="signup" />
      <div className="mt-7">
        <SignupForm
          draft={draft}
          onDraft={setDraft}
          notice={pending?.expired && 'That took too long. Please sign up again.'}
        />
      </div>
      <p className="mt-6 text-center text-[14px] text-[#5c667a]">
        Already have an account?{' '}
        <Link
          to={{ pathname: '/login', search }}
          replace
          className="font-semibold text-[#2557d6] hover:underline"
        >
          Log in
        </Link>
      </p>
    </>
  );
}
