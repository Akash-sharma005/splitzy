import { Link, useLocation } from 'react-router-dom';
import AuthSwitch from '../components/AuthSwitch.jsx';
import FormArt from '../components/FormArt.jsx';
import GoogleButton from '../components/GoogleButton.jsx';
import { LoginForm } from '../components/LoginForm.jsx';

export default function LoginPage() {
  const { search } = useLocation();
  return (
    <>
      <FormArt name="login" />
      <h2 className="font-display text-[40px] leading-[1.05] font-semibold tracking-[-0.02em]">
        Welcome back
      </h2>
      <p className="mt-2 mb-7 text-[15px] text-[#5c667a]">
        Log in to see your balances and pending UPI confirmations.
      </p>
      <AuthSwitch mode="login" />
      <GoogleButton from="login" />
      <div className="mt-7">
        <LoginForm />
      </div>
      <p className="mt-6 text-center text-[14px] text-[#5c667a]">
        New to Splitzy?{' '}
        <Link
          to={{ pathname: '/signup', search }}
          replace
          className="font-semibold text-[#2557d6] hover:underline"
        >
          Create an account
        </Link>
      </p>
    </>
  );
}
