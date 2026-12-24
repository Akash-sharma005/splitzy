import { lazy } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { GROUP_TYPES } from '@splitzy/shared';
import { Button } from '../../../components/ui/Button.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import { Modal } from '../../../components/ui/Modal.jsx';
import { Sky } from '../../../components/three/Sky.jsx';
import { useMediaQuery } from '../../../hooks/useMediaQuery.js';
import { rupees } from '../../../lib/money.js';
import { authErrorMessage } from '../../auth/lib/errors.js';
import { firstName } from '../../dashboard/lib/greeting.js';
import { useReminder, useSendReminder } from '../hooks.js';

const PostScene = lazy(() => import('../three/PostScene.jsx'));

/** Reminding a friend who owes me, opened by the address: ?remind=<groupId>.<friendId> */
export function RemindDialog() {
  const [params] = useSearchParams();
  const [groupId, friendId] = (params.get('remind') ?? '').split('.');
  // A new friend starts fresh, without the last one's "sent".
  return <Remind key={`${groupId}.${friendId}`} groupId={groupId} friendId={friendId} />;
}

function Remind({ groupId, friendId }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const wide = useMediaQuery('(min-width: 860px)');
  const { data, error } = useReminder(groupId, friendId);
  const send = useSendReminder(groupId, friendId);
  const close = () => groupId && navigate(pathname, { replace: true });

  const name = firstName(data?.to.name);
  let stage = 'ask';
  if (error && !data) stage = 'error';
  else if (send.isSuccess) stage = 'sent';
  else if (data?.saysPaid) stage = 'paid';
  else if (data?.amountPaise === 0) stage = 'clear';
  else if (data?.remindedToday) stage = 'today';

  const title = {
    ask: `Remind ${name}`,
    sent: 'Reminder sent!',
    today: 'Already reminded today',
    paid: `${name} says it’s paid`,
    clear: 'All settled!',
    error: 'We couldn’t open this',
  }[stage];
  const words = {
    ask: 'We’ll send a friendly note with a link to pay.',
    sent: `${name} can pay you in one tap.`,
    today: `You can remind ${name} again tomorrow.`,
    paid: 'Did you get it?',
    clear: `${name} owes you nothing here.`,
    error:
      error?.status === 404
        ? 'It isn’t in your groups any more.'
        : error && authErrorMessage(error),
  }[stage];
  const owes = ['ask', 'sent', 'today'].includes(stage) && data;

  return (
    <Modal
      open={Boolean(groupId && (data || error))}
      onClose={close}
      className="gr-modal rm-modal"
      title={title}
      art={
        <Sky
          scene={PostScene}
          look="post"
          still="/images/scenes/post.webp"
          name={name}
          amount={data?.amountPaise ? rupees(data.amountPaise) : ''}
          posted={['sent', 'today'].includes(stage)}
          narrow={!wide}
        />
      }
    >
      <div className="gr-side" role="status">
        {owes && (
          <div className="ex-net fr-big">
            <small>
              {data.group.type === GROUP_TYPES.DIRECT
                ? 'Owes you'
                : `Owes you in ${data.group.name}`}
            </small>
            <b className="pos">{rupees(data.amountPaise)}</b>
          </div>
        )}
        <p>{words}</p>
        {send.error && stage === 'ask' && (
          <p className="gr-error" role="alert">
            {authErrorMessage(send.error)}
          </p>
        )}
        {stage === 'ask' && (
          <Button loading={send.isPending} onClick={() => send.mutate()}>
            <Icon name="mail" size={20} />
            Send reminder
          </Button>
        )}
        {stage === 'paid' && <Button to={`/app/groups/${groupId}`}>Check it</Button>}
        {!['ask', 'paid'].includes(stage) && <Button onClick={close}>Done</Button>}
      </div>
    </Modal>
  );
}
