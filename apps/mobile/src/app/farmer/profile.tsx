import { tr } from '@savran/i18n';
import { Placeholder } from '@/components/Placeholder';

export default function Screen() {
  return <Placeholder label={tr.appName} title={tr.farmerTabs.profile} showRoleChange />;
}
