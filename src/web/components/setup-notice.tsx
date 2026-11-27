import type { Configuration } from '../../shared/contracts';
import { useT } from '../lib/i18n';
import { Notice } from './ui';

export function SetupNotice({ configuration }: { configuration: Configuration }) {
  const t = useT();
  if (configuration.integrationsReady) return null;
  return <Notice kind="info">{t('setup.appsUnavailable')}</Notice>;
}
