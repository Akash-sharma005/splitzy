import { Link } from 'react-router-dom';

/** Temporary page for "Forgot password?" until the reset flow is built (next step). */
export default function ComingSoonPage() {
  return (
    <div className="text-center">
      <h2 className="font-display text-[34px] leading-[1.1] font-semibold tracking-[-0.02em]">
        Password reset is on its way
      </h2>
      <p className="mt-3 text-[15px] text-[#5c667a]">
        This page is being built next. For now, log in with your password or create a new account.
      </p>
      <Link
        to="/login"
        className="mt-7 inline-flex rounded-full bg-[#eef1f6] px-5 py-2.5 text-[14px] font-semibold hover:bg-[#e2e6ee]"
      >
        ← Back to log in
      </Link>
    </div>
  );
}
