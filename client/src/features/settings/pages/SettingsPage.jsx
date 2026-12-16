import { Placeholder } from '../../../components/ui/Placeholder.jsx';

export default function SettingsPage() {
  return (
    <Placeholder
      title="Settings"
      todo={[
        'Name, UPI ID, avatar, email reminders (useUpdateProfile)',
        'Change password',
        'Log out of all devices',
      ]}
    />
  );
}
