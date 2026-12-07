import { tr } from '@savran/i18n';
import { Placeholder } from '@/components/Placeholder';

export default function Screen() {
  return <Placeholder label={tr.plan.title} title={tr.dealerTabs.plans} />;
}
