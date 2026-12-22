import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { useUpdateProfile } from '../../settings/hooks.js';
import { useAuth } from '../AuthContext.jsx';
import Confetti from '../components/Confetti.jsx';
import { FormAlert, SubmitButton, TextField } from '../components/Fields.jsx';
import StatusIcon from '../components/StatusIcon.jsx';
import { authErrorMessage, fieldErrors } from '../lib/errors.js';
import { inviteTokenFrom } from '../lib/invite.js';

const UPI = /^[\w.-]{2,256}@[a-zA-Z][a-zA-Z]{2,64}$/;
const upiSchema = z.object({
  upiId: z
    .string()
    .trim()
    .min(1, 'Enter your UPI ID, or skip for now')
    .regex(UPI, 'Enter a valid UPI ID, like name@okaxis'),
});

/** Three quick steps after signing up: hello, add a UPI ID, start a first group. */
export default function WelcomePage() {
  const [step, setStep] = useState(0);
  return (
    <>
      <div
        className="mb-8 flex gap-2"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={3}
        aria-valuenow={step + 1}
        aria-label={`Step ${step + 1} of 3`}
      >
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#e2e6ee]">
            <span
              className="block h-full rounded-full bg-[#2557d6] transition-[width] duration-500 ease-out"
              style={{ width: i <= step ? '100%' : '0%' }}
            />
          </span>
        ))}
      </div>
      <div key={step} className="auth-card-enter">
        {step === 0 && <Hello onNext={() => setStep(1)} />}
        {step === 1 && <AddUpi onNext={() => setStep(2)} />}
        {step === 2 && <FirstGroup />}
      </div>
    </>
  );
}

function Hello({ onNext }) {
  const { user } = useAuth();
  const first = user?.name?.trim().split(/\s+/)[0] || 'there';
  return (
    <>
      <StatusIcon name="wave" tone="blue" />
      <h2 className="font-display mt-5 text-[40px] leading-[1.05] font-semibold tracking-[-0.02em]">
        Welcome, {first}
      </h2>
      <p className="mt-3 text-[16px] text-[#5c667a]">
        Two quick steps and you're ready to split. You can change anything later.
      </p>
      <button
        type="button"
        onClick={onNext}
        className="auth-btn mt-8 flex h-[52px] w-full items-center justify-center rounded-full text-[15px] font-semibold text-white"
      >
        Let's go
      </button>
    </>
  );
}

function AddUpi({ onNext }) {
  const { user } = useAuth();
  const save = useUpdateProfile();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(upiSchema), defaultValues: { upiId: user?.upiId || '' } });

  const onSubmit = ({ upiId }) =>
    save.mutate(
      { upiId },
      {
        onSuccess: onNext,
        onError: (err) => {
          const f = fieldErrors(err);
          if (f.upiId) setError('upiId', { message: f.upiId });
        },
      },
    );

  return (
    <>
      <h2 className="font-display text-[34px] leading-[1.08] font-semibold tracking-[-0.02em]">
        How should friends pay you?
      </h2>
      <p className="mt-3 mb-7 text-[15px] text-[#5c667a]">
        Add your UPI ID so "Settle up" opens their UPI app with the exact amount. No gateway, no
        fees.
      </p>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5">
        <FormAlert>
          {save.error && !fieldErrors(save.error).upiId && authErrorMessage(save.error)}
        </FormAlert>
        <TextField
          label="UPI ID"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="name@okaxis"
          error={errors.upiId?.message}
          {...register('upiId')}
        />
        <SubmitButton busy={save.isPending} busyText="Saving…">
          Save and continue
        </SubmitButton>
        <button
          type="button"
          onClick={onNext}
          className="h-11 rounded-full text-[14px] font-semibold text-[#5c667a] hover:bg-[#eef1f6] hover:text-[#161c26]"
        >
          Skip for now
        </button>
      </form>
    </>
  );
}

function FirstGroup() {
  const navigate = useNavigate();
  const [joining, setJoining] = useState(false);
  const [link, setLink] = useState('');
  const [error, setError] = useState('');

  const join = (e) => {
    e.preventDefault();
    const token = inviteTokenFrom(link);
    if (!token) return setError('Paste the invite link your friend sent you');
    navigate(`/invite/${encodeURIComponent(token)}`);
  };

  const options = [
    {
      key: 'create',
      title: 'Create a group',
      sub: 'A trip, a flat or an office lunch crew',
      tone: 'bg-[#ebf1fc] text-[#2557d6]',
      icon: 'M4 7h16v12H4zM9 7V5h6v2M12 11v4M10 13h4',
      onClick: () => navigate('/app/groups?new'),
    },
    {
      key: 'join',
      title: 'Join with an invite link',
      sub: 'A friend already made the group',
      tone: 'bg-[#e6f7f5] text-[#0f766e]',
      icon: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
      onClick: () => setJoining((j) => !j),
    },
    {
      key: 'look',
      title: 'Look around first',
      sub: 'Open your dashboard',
      tone: 'bg-[#fef3c7] text-[#b45309]',
      icon: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z',
      onClick: () => navigate('/app'),
    },
  ];

  return (
    <>
      <Confetti fire />
      <h2 className="font-display text-[34px] leading-[1.08] font-semibold tracking-[-0.02em]">
        Start your first group
      </h2>
      <p className="mt-3 mb-7 text-[15px] text-[#5c667a]">Pick one. You can do the others later.</p>
      <div className="grid gap-3">
        {options.map((o) => (
          <div key={o.key}>
            <button
              type="button"
              onClick={o.onClick}
              aria-expanded={o.key === 'join' ? joining : undefined}
              className="group flex w-full items-center gap-4 rounded-2xl border border-[#e2e6ee] bg-white p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2557d6] hover:shadow-[0_14px_30px_-18px_rgba(37,87,214,0.6)]"
            >
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${o.tone}`}>
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={o.icon} />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold">{o.title}</span>
                <span className="block text-[13px] text-[#5c667a]">{o.sub}</span>
              </span>
              <span
                aria-hidden="true"
                className="text-[#98a1b3] transition-transform group-hover:translate-x-1 group-hover:text-[#2557d6]"
              >
                →
              </span>
            </button>
            {o.key === 'join' && joining && (
              <form
                onSubmit={join}
                noValidate
                className="auth-card-enter mt-3 grid gap-3 rounded-2xl bg-[#f1f4f9] p-4"
              >
                <TextField
                  label="Invite link"
                  placeholder="https://splitzy.app/invite/…"
                  value={link}
                  onChange={(e) => {
                    setLink(e.target.value);
                    setError('');
                  }}
                  error={error}
                  autoFocus
                />
                <button
                  type="submit"
                  className="auth-btn h-11 rounded-full text-[14px] font-semibold text-white"
                >
                  Open invite
                </button>
              </form>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
