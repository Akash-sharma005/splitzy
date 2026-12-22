import { Avatar } from '../../../components/ui/Avatar.jsx';

/** One round profile photo, or the first letter on the person's colour. */
export function Face({ person, color, size = 46 }) {
  return (
    <span className="gr-faces fr-face" aria-hidden="true">
      <span style={{ '--face': color }}>
        <Avatar name={person.name} src={person.avatarUrl} size={size} />
      </span>
    </span>
  );
}
