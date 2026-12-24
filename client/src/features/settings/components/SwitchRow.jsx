import { Icon } from '../../../components/ui/Icon.jsx';
import { useUpdateProfile } from '../hooks.js';

/** One on/off setting of mine. It moves at once and goes back if saving fails. */
export function SwitchRow({ icon, label, hint, field, on }) {
  const save = useUpdateProfile();
  const shown = save.isPending ? save.variables[field] : on;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={shown}
      className="pf-row pf-switch"
      onClick={() => !save.isPending && save.mutate({ [field]: !on })}
    >
      <span className="pf-tile">
        <Icon name={icon} />
      </span>
      <b>
        {label}
        <small role={save.error ? 'alert' : undefined}>
          {save.error ? 'Couldn’t save. Try again.' : hint}
        </small>
      </b>
      <i aria-hidden="true" />
    </button>
  );
}
