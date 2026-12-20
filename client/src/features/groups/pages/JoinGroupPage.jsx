import { useParams } from 'react-router-dom';
import { Placeholder } from '../../../components/ui/Placeholder.jsx';

export default function JoinGroupPage() {
  const { token } = useParams();
  return (
    <Placeholder
      title="Join group"
      todo={[
        `Preview invite ${token.slice(0, 6)}… (useInvitePreview)`,
        'Log in / sign up with ?redirect=, then useJoinGroup',
      ]}
    />
  );
}
