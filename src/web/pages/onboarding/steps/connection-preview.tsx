import { t } from '../../../lib/i18n';
import type { RevealStep } from '../motion';

export const connectionSequence: RevealStep[] = [{ typing: 500 }, { wait: 200 }, { wait: 200 }];

export const emailCopy = {
  get introduction() {
    return t('onboarding.email.introduction');
  },
  get action() {
    return t('onboarding.email.connectViaComposio');
  },
  get note() {
    return t('onboarding.email.composioNote');
  },
};

export function ComposioMark({ src = '/logos/composio.svg' }: { src?: string }) {
  return (
    <span
      className="ob-composio"
      aria-hidden="true"
      style={{ maskImage: `url(${src})`, WebkitMaskImage: `url(${src})` }}
    />
  );
}
