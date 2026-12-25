import { useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button.jsx';
import { useMediaQuery } from '../../../hooks/useMediaQuery.js';
import { useSlow } from '../../../hooks/useSlow.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import { authErrorMessage } from '../../auth/lib/errors.js';
import SplitzyLogo from '../../landing/components/SplitzyLogo.jsx';
import { Faces } from '../components/Faces.jsx';
import { GroupIsland } from '../components/GroupIsland.jsx';
import { useInvitePreview, useJoinGroup } from '../hooks.js';
import { islandPicture } from '../lib/groupTypes.js';
import { namesText, toFigures } from '../lib/people.js';
import { rememberJoin, takePendingJoin } from '../lib/pendingJoin.js';
import '../../../styles/app.css';

/** Opened from an invite link. Public: people may not have an account yet. */
export default function JoinGroupPage() {
  const { token } = useParams();
  const invite = useInvitePreview(token);
  const { isLoading, error, retry } = useAuth();

  let content;
  if (error && !isLoading) content = <Problem error={error} retry={retry} />;
  else if (invite.data && !isLoading) content = <Invite token={token} invite={invite.data} />;
  else if (invite.error) content = <Problem error={invite.error} retry={invite.refetch} />;
  else content = <Opening />;

  return (
    <main className="app-root gr-invite">
      <title>{invite.data ? `Join ${invite.data.name} · Splitzy` : 'Join a group · Splitzy'}</title>
      <meta name="robots" content="noindex" />
      <header>
        <Link to="/" aria-label="Splitzy homepage">
          <SplitzyLogo />
        </Link>
      </header>
      {content}
    </main>
  );
}

function Opening() {
  const slow = useSlow();
  return (
    <p role="status">
      {slow ? 'Still opening. The first visit can take up to a minute…' : 'Opening your invite…'}
    </p>
  );
}

function Invite({ token, invite }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const join = useJoinGroup();
  const wide = useMediaQuery('(min-width: 860px)');
  const members = useMemo(
    () => invite.memberNames.map((name, i) => ({ id: String(i), name })),
    [invite.memberNames],
  );
  const figures = useMemo(() => toFigures(members), [members]);
  const back = `?redirect=${encodeURIComponent(`/invite/${token}`)}`;

  const joinNow = () =>
    join.mutate(token, {
      onSuccess: ({ groupId, alreadyMember }) =>
        navigate(`/app/groups/${groupId}`, {
          replace: true,
          state: { justJoined: !alreadyMember },
        }),
    });
  const tapJoin = () => {
    if (user) return joinNow();
    rememberJoin(token);
    return navigate(`/signup${back}`);
  };

  // Back from signing up or logging in: finish the join they already asked for.
  const checked = useRef(false);
  useEffect(() => {
    if (!user || checked.current) return;
    checked.current = true;
    if (takePendingJoin(token)) joinNow();
  });

  if (join.error?.code === 'INVITE_INVALID') return <Problem error={join.error} />;
  const full = invite.isFull || join.error?.code === 'GROUP_FULL';

  return (
    <>
      <div className="gr-invite-island">
        <GroupIsland
          type={invite.type}
          name={invite.name}
          people={figures}
          lift={wide ? -0.1 : 0}
          zoom={wide ? 0.8 : 1}
        />
      </div>
      <section>
        <p>{invite.invitedBy ? `${invite.invitedBy} invited you to` : 'You’re invited to'}</p>
        <h1>{invite.name}</h1>
        <div className="gr-in">
          <Faces people={members} max={3} size={38} />
          <span>
            {namesText(invite.memberNames, invite.memberCount)}{' '}
            {invite.memberCount === 1 ? 'is' : 'are'} in
          </span>
        </div>
        {full ? (
          <p>This group is full, so nobody else can join.</p>
        ) : (
          <>
            {join.error && (
              <p className="gr-error" role="alert">
                {authErrorMessage(join.error)}
              </p>
            )}
            <Button onClick={tapJoin} loading={join.isPending}>
              Join the group
            </Button>
            {user ? (
              <small>Joining as {user.name}</small>
            ) : (
              <small>
                New here? Sign up, and you’re in.{' '}
                <Link to={`/login${back}`} onClick={() => rememberJoin(token)}>
                  I have an account
                </Link>
              </small>
            )}
          </>
        )}
      </section>
    </>
  );
}

function Problem({ error, retry }) {
  const gone = error.status === 404 || error.code === 'VALIDATION_ERROR';
  return (
    <section className="gr-gone">
      <img src={islandPicture('trip')} alt="" />
      <h1>{gone ? 'This link has expired' : 'Something went wrong'}</h1>
      <p role="alert">{gone ? 'Ask your friend for a new one.' : authErrorMessage(error)}</p>
      {gone ? (
        <Button to="/">Go to Splitzy</Button>
      ) : (
        <Button onClick={() => retry?.()}>Try again</Button>
      )}
    </section>
  );
}
