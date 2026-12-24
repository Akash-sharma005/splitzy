import { lazy, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { GROUP_TYPES, buildUpiLinks } from '@splitzy/shared';
import { Button } from '../../../components/ui/Button.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import { Modal } from '../../../components/ui/Modal.jsx';
import { Sky } from '../../../components/three/Sky.jsx';
import { useMediaQuery } from '../../../hooks/useMediaQuery.js';
import { rupees } from '../../../lib/money.js';
import { newId } from '../../../lib/newId.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import Confetti from '../../auth/components/Confetti.jsx';
import { authErrorMessage, blockingError, fieldErrors } from '../../auth/lib/errors.js';
import { useSimplifiedBalances } from '../../balances/hooks.js';
import { useFriends } from '../../friends/hooks.js';
import { MY_COLOR, friendColors } from '../../friends/lib/friends.js';
import { useCancelPayment, usePayInfo, useSendPayment, useSettlements } from '../hooks.js';

const SettleScene = lazy(() => import('../three/SettleScene.jsx'));
const APPS = [
  ['gpay', 'Google Pay'],
  ['phonepe', 'PhonePe'],
  ['paytm', 'Paytm'],
];
const isIphone = () => /iPhone|iPad/.test(navigator.userAgent);
const placeOf = (group) =>
  group.type === GROUP_TYPES.DIRECT ? 'between you two' : `in ${group.name}`;

/**
 * Settling up, opened by the address:
 *   ?pay=<groupId>.<userId>        I pay someone
 *   ?got=<groupId>.<settlementId>  someone's payment that I just confirmed
 */
export function SettleDialog() {
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const wide = useMediaQuery('(min-width: 860px)');
  const [groupId, id] = (params.get('pay') ?? params.get('got') ?? '').split('.');
  const paying = params.has('pay');
  const infoQuery = usePayInfo(paying ? groupId : undefined, id);
  const info = infoQuery.data;
  const listQuery = useSettlements(groupId || undefined);
  const all = listQuery.data;
  const { data: money } = useSimplifiedBalances(groupId || undefined);
  const { data: friends } = useFriends();
  const [watching, setWatching] = useState(null);
  const [again, setAgain] = useState(null); // the refused payment I am sending again

  // The list is newest first.
  const last = all?.find((s) =>
    paying ? s.from.id === user?.id && s.to.id === id : s.id === id && s.status === 'confirmed',
  );
  const other = paying ? info?.to : last?.from;
  // An older payment that was confirmed long ago is not news: only the one I am waiting for is.
  if (last?.status === 'pending' && watching !== last.id) setWatching(last.id);
  const old = paying && last?.status === 'confirmed' && watching !== last.id;
  const error = blockingError(infoQuery) ?? blockingError(listQuery);
  const ready = Boolean(all && other);
  let stage =
    !last || old || last.id === again
      ? 'pay'
      : { pending: 'waiting', confirmed: 'done', rejected: 'no' }[last.status];
  // An old link, or the balance changed meanwhile: there is nothing to pay any more.
  if (['pay', 'no'].includes(stage) && info?.amountPaise === 0) stage = 'clear';
  if (error) stage = 'error';
  // What the phones show: what I am about to pay, or the payment itself.
  const shownPaise = stage === 'pay' ? info?.amountPaise : last?.amountPaise;
  const color = friendColors(friends ?? [])[other?.id] ?? '#888';
  const close = () => {
    setAgain(null);
    setWatching(null);
    if (groupId) navigate(pathname, { replace: true });
  };
  const name = other?.name ?? ''; // whole, so nobody pays the wrong Rahul
  const meFace = { name: 'You', color: MY_COLOR };
  // A part payment leaves something open.
  const left = money?.transfers.find((t) => t.from.id === last?.from.id && t.to.id === last?.to.id);
  const title = {
    pay: `Pay ${name}`,
    waiting: `Waiting for ${name}`,
    no: `${name} hasn’t got it`,
    clear: 'All settled!',
    error: 'We couldn’t open this',
    done: left ? `${paying ? `${name} got it` : 'You got it'}!` : 'All settled!',
  }[stage];

  return (
    <Modal
      open={ready || Boolean(error)}
      onClose={close}
      className="gr-modal st-modal"
      title={title}
      art={
        <Sky
          scene={SettleScene}
          look="phones"
          still="/images/scenes/phones.webp"
          payer={paying ? meFace : { name, color }}
          receiver={paying ? { name, color } : meFace}
          amount={shownPaise ? rupees(shownPaise) : ''}
          stage={{ clear: 'done', error: 'pay' }[stage] ?? stage}
          narrow={!wide}
        />
      }
    >
      {stage === 'pay' && info && (
        <Pay key={info.amountPaise} info={info} name={name} groupId={groupId} wide={wide} />
      )}
      {(stage === 'clear' || stage === 'error') && (
        <div className="gr-side">
          <p>
            {stage === 'clear' && `You owe ${name} nothing ${placeOf(info.group)}.`}
            {stage === 'error' &&
              (error.status === 404
                ? 'It isn’t in your groups any more.'
                : authErrorMessage(error))}
          </p>
          <Button onClick={close}>Done</Button>
        </div>
      )}
      {stage === 'waiting' && <Waiting s={last} name={name} groupId={groupId} onDone={close} />}
      {stage === 'no' && (
        <div className="gr-side">
          <p>Check your UPI app. If it went through, ask {name} to look again.</p>
          <Button onClick={() => setAgain(last.id)}>Try again</Button>
        </div>
      )}
      {stage === 'done' && (
        <div className="gr-side">
          <p className="ex-net st-sum">
            <b className="pos">{rupees(last.amountPaise)}</b>
          </p>
          <p>
            {left
              ? `${rupees(left.amountPaise)} left ${placeOf(last.group)}.`
              : `${paying ? 'You’re' : `${name} is`} clear ${placeOf(last.group)}.`}
          </p>
          <Button onClick={close}>Done</Button>
          <Confetti
            fire
            origin={() => ({
              x: innerWidth * (wide ? 0.36 : 0.5),
              y: innerHeight * (wide ? 0.45 : 0.3),
            })}
          />
        </div>
      )}
    </Modal>
  );
}

function Pay({ info, name, groupId, wide }) {
  const [way, setWay] = useState(info.upiId ? 'upi' : 'cash');
  const [rupee, setRupee] = useState(String(info.amountPaise / 100));
  const [copied, setCopied] = useState(false);
  const [paymentId] = useState(newId); // the same when sending is tried again
  const send = useSendPayment(groupId);
  const paise = Math.round(Number(rupee) * 100) || 0;
  const wrong = paise <= 0 || paise > info.amountPaise;
  const { mutate } = send;
  const problem =
    send.error && (fieldErrors(send.error).amountPaise ?? authErrorMessage(send.error));
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(info.upiId);
      setCopied(true);
    } catch {
      // Not allowed here: the ID is on the screen to type over.
    }
  };
  // No amount in the link: Google Pay may refuse it for a personal UPI ID. The ID is copied as
  // well, in case the app opens without it.
  const openApp = async (app) => {
    await copy();
    const { apps } = buildUpiLinks({
      upiId: info.upiId,
      payeeName: info.to.name,
      iphone: isIphone(),
    });
    window.location.href = apps[app];
  };
  // The code always asks for the amount typed above.
  const qr =
    info.upiId &&
    buildUpiLinks({
      upiId: info.upiId,
      payeeName: info.to.name,
      amountPaise: wrong ? undefined : paise,
      note: `Splitzy ${info.group.name}`,
    }).upi;
  const id = (
    <button type="button" className={`st-id ${copied ? 'ok' : ''}`} onClick={copy}>
      <span>
        <small>{name}’s UPI ID</small>
        <b>{info.upiId}</b>
      </span>
      <u>
        {copied && <Icon name="check" size={16} />}
        {copied ? 'Copied' : 'Copy'}
      </u>
    </button>
  );
  return (
    <div className="gr-side">
      <div className="st-money">
        <label className="ex-amount">
          <span>₹</span>
          <input
            aria-label="Amount in rupees"
            inputMode="decimal"
            value={rupee}
            onChange={(e) => /^\d*\.?\d{0,2}$/.test(e.target.value) && setRupee(e.target.value)}
          />
        </label>
        <small className={paise > info.amountPaise ? 'neg' : undefined}>
          {paise > info.amountPaise ? `You only owe ${rupees(info.amountPaise)}` : info.group.name}
        </small>
      </div>
      <div
        className="ac-tabs st-ways"
        role="group"
        aria-label="How"
        style={{ '--i': way === 'upi' ? 0 : 1 }}
      >
        {[
          ['upi', 'UPI'],
          ['cash', 'Cash'],
        ].map(([k, l]) => (
          <button key={k} type="button" aria-pressed={way === k} onClick={() => setWay(k)}>
            {l}
          </button>
        ))}
      </div>
      <div className="st-how">
        {way === 'cash' && (
          <div className="st-cash">
            <svg viewBox="0 0 120 76" aria-hidden="true">
              <rect
                x="10"
                y="4"
                width="100"
                height="56"
                rx="9"
                fill="#a7e3cf"
                transform="rotate(-5 60 32)"
              />
              <rect
                x="10"
                y="12"
                width="100"
                height="56"
                rx="9"
                fill="#d9f7f1"
                stroke="#0f766e"
                strokeWidth="2.500"
              />
              <circle cx="60" cy="40" r="17" fill="#fff" stroke="#0f766e" strokeWidth="2.500" />
              <path
                d="M53 32h14M53 38h14M56 32c9 0 9 11-1 11l9 8"
                fill="none"
                stroke="#0f766e"
                strokeWidth="2.800"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <p>Give {name} the cash, then tap below.</p>
          </div>
        )}
        {way === 'upi' && !info.upiId && (
          <p className="st-none">{name} hasn’t added a UPI ID yet. Pay in cash, or ask for it.</p>
        )}
        {way === 'upi' && info.upiId && wide && (
          <div className="st-scan">
            <span>
              <QRCodeSVG value={qr} size={148} fgColor="#16368a" level="M" />
            </span>
            <div>
              <b>Scan with any UPI app</b>
              {id}
            </div>
          </div>
        )}
        {way === 'upi' && info.upiId && !wide && (
          <>
            {id}
            <div className="st-apps">
              {APPS.map(([k, l]) => (
                <button key={k} type="button" onClick={() => openApp(k)}>
                  {l}
                </button>
              ))}
            </div>
            <small>
              Opens your app and copies the ID.{!wrong && ` Type ${rupees(paise)} there.`}
            </small>
          </>
        )}
      </div>
      {problem && (
        <p className="gr-error" role="alert">
          {problem}
        </p>
      )}
      <Button
        disabled={wrong || (way === 'upi' && !info.upiId)}
        loading={send.isPending}
        onClick={() => mutate({ id: paymentId, to: info.to.id, amountPaise: paise, method: way })}
      >
        I’ve paid {paise > 0 && rupees(paise)}
      </Button>
    </div>
  );
}

function Waiting({ s, name, groupId, onDone }) {
  const cancel = useCancelPayment(groupId);
  return (
    <div className="gr-side">
      <p className="ex-net st-sum">
        <b>{rupees(s.amountPaise)}</b>
      </p>
      <p>Your balance clears when {name} says yes.</p>
      <Button onClick={onDone}>Done</Button>
      {cancel.error && (
        <p className="gr-error" role="alert">
          {authErrorMessage(cancel.error)}
        </p>
      )}
      <Button variant="ghost" loading={cancel.isPending} onClick={() => cancel.mutate(s.id)}>
        I didn’t pay
      </Button>
    </div>
  );
}
