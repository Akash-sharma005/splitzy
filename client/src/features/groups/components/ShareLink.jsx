import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { MEMBER_ROLES } from '@splitzy/shared';
import { Button } from '../../../components/ui/Button.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import Confetti from '../../auth/components/Confetti.jsx';
import { authErrorMessage } from '../../auth/lib/errors.js';
import { useInviteLink, useNewInviteLink, useTurnOffInviteLink } from '../hooks.js';
import { expiryText, inviteUrl, shortUrl, whatsAppUrl } from '../lib/inviteLink.js';

/** WhatsApp, copy or QR code for the group's invite link. */
export function ShareLink({ group, justMade, onDone }) {
  const link = useInviteLink(group.id);
  const [party, setParty] = useState(false);

  // Wait for the pop-up to land, so the confetti covers the whole screen.
  useEffect(() => {
    if (!justMade) return undefined;
    const timer = setTimeout(() => setParty(true), 500);
    return () => clearTimeout(timer);
  }, [justMade]);

  return (
    <div className="gr-side">
      {link.data?.token && <p>Now bring your friends in.</p>}
      {link.isPending && <p role="status">Getting your link…</p>}
      {link.isError && (
        <>
          <p className="gr-error" role="alert">
            {authErrorMessage(link.error)}
          </p>
          <Button onClick={() => link.refetch()}>Try again</Button>
        </>
      )}
      {link.data?.token && <LinkButtons group={group} link={link.data} justMade={justMade} />}
      {link.data && !link.data.token && <NoLink group={group} />}
      <Button variant="ghost" onClick={onDone}>
        {justMade ? 'Go to group' : 'Done'}
      </Button>
      {party && (
        <Confetti
          fire
          origin={() => ({ x: window.innerWidth * 0.4, y: window.innerHeight * 0.35 })}
        />
      )}
    </div>
  );
}

function LinkButtons({ group, link, justMade }) {
  const url = inviteUrl(link.token);
  const [showQr, setShowQr] = useState(false);
  const [copy, setCopy] = useState('Copy');

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopy('Copied!');
    } catch {
      setCopy('Couldn’t copy'); // blocked by the browser: the link can still be selected
    }
  };
  useEffect(() => {
    if (copy === 'Copy') return undefined;
    const timer = setTimeout(() => setCopy('Copy'), 2500);
    return () => clearTimeout(timer);
  }, [copy]);

  return (
    <>
      {showQr ? (
        <div className="gr-qr">
          <QRCodeSVG
            value={url}
            size={176}
            marginSize={2}
            fgColor="#16368a"
            title="Invite QR code"
          />
          Friends can scan this
        </div>
      ) : (
        <a
          className="ui-btn gr-whatsapp"
          href={whatsAppUrl(group.name, url)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Icon name="whatsapp" />
          Share on WhatsApp
        </a>
      )}
      <div className="gr-link">
        <span>{shortUrl(url)}</span>
        <button type="button" onClick={copyLink} aria-live="polite">
          {copy}
        </button>
      </div>
      <Button variant="soft" onClick={() => setShowQr(!showQr)}>
        {showQr ? 'Hide QR code' : 'Show QR code'}
      </Button>
      <small>{expiryText(link.expiresAt)}</small>
      {group.myRole === MEMBER_ROLES.ADMIN && !justMade && <TurnOff group={group} />}
    </>
  );
}

/** Admins only, and it asks first because links already sent stop working. */
function TurnOff({ group }) {
  const [asking, setAsking] = useState(false);
  const off = useTurnOffInviteLink(group.id);
  if (!asking) {
    return (
      <Button variant="ghost" onClick={() => setAsking(true)}>
        Turn off this link
      </Button>
    );
  }
  return (
    <div className="gr-ask">
      <p>Links you already sent will stop working. You can make a new one after.</p>
      {off.error && (
        <p className="gr-error" role="alert">
          {authErrorMessage(off.error)}
        </p>
      )}
      <Button variant="secondary" onClick={() => setAsking(false)}>
        Keep it
      </Button>
      <Button variant="danger" loading={off.isPending} onClick={() => off.mutate()}>
        Turn off
      </Button>
    </div>
  );
}

/** The link expired or was turned off. */
function NoLink({ group }) {
  const renew = useNewInviteLink(group.id);
  if (group.myRole !== MEMBER_ROLES.ADMIN) {
    return <p>There’s no working link right now. Ask a group admin for one.</p>;
  }
  return (
    <>
      <p>There’s no working link right now.</p>
      {renew.error && (
        <p className="gr-error" role="alert">
          {authErrorMessage(renew.error)}
        </p>
      )}
      <Button loading={renew.isPending} onClick={() => renew.mutate()}>
        <Icon name="link" size={20} />
        Make a new link
      </Button>
    </>
  );
}
