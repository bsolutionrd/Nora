import { useState } from 'react';
import { KeepOutList } from './keep-out-list';
import { Button, Notice, Switch } from './ui';
import { api, errorMessage, post } from '../lib/api';
import { usePageData } from '../hooks/use-page-data';
import { useT } from '../lib/i18n';

type Permission = 'granted' | 'denied' | 'not_required' | 'unknown';
type Status = {
  available: boolean;
  platform: string;
  enabled: boolean;
  keptOut: string[];
  permissions: {
    accessibility: Permission;
    screen: Permission;
    ready: boolean;
    sandboxed: boolean;
  };
};
const path = '/api/computer-use';
type TranslateFn = (key: string, vars?: Record<string, string | number>) => string;
const getPermissionText = (t: TranslateFn) => ({
  accessibility: {
    label: t('settings.computer.accessibility'),
    hint: t('settings.computer.readWindows'),
  },
  screen: {
    label: t('settings.computer.screenRecording'),
    hint: t('settings.computer.screenshot'),
  },
});

export function ComputerUseSettings() {
  const t = useT();
  const permissionText = getPermissionText(t);
  const { data, error: loadError, update, refresh } = usePageData<Status>(path);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!data)
    return loadError ? (
      <section className="account-region">
        <Notice>{loadError}</Notice>
        <Button variant="secondary" size="sm" onClick={() => void refresh()}>
          {t('common.tryAgain')}
        </Button>
      </section>
    ) : null;
  if (!data.available)
    return (
      <section className="account-region">
        <p className="field-hint">{t('settings.computer.desktopOnly')}</p>
      </section>
    );

  async function save(request: () => Promise<Status>) {
    setBusy(true);
    setError('');
    try {
      const saved = await request();
      update(() => saved);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  const mac = data.platform === 'darwin';
  const label = mac ? t('settings.computer.useAppsMac') : t('settings.computer.useApps');
  const fileManager = mac
    ? 'Finder'
    : data.platform === 'win32'
      ? t('settings.computer.fileExplorer')
      : t('settings.computer.fileManagers');
  const permissions = (['accessibility', 'screen'] as const).filter(
    (which) => data.permissions[which] !== 'not_required' && (mac || which === 'accessibility'),
  );

  return (
    <>
      <section className="account-region">
        <div className="account-preference-row">
          <span>{label}</span>
          <Switch
            checked={data.enabled}
            disabled={busy}
            aria-label={label}
            onCheckedChange={(enabled) =>
              void save(() =>
                api<Status>(path, { method: 'PATCH', body: JSON.stringify({ enabled }) }),
              )
            }
          />
        </div>
        <p className="field-hint">
          {t('computerUse.experimentalStart')} {fileManager} {t('computerUse.experimentalEnd')}
        </p>
      </section>
      {data.enabled && data.platform === 'linux' && !data.permissions.ready && (
        <section className="account-region">
          <p className="field-hint">
            {data.permissions.sandboxed
              ? t('settings.computer.flatpak')
              : t('settings.computer.noA11y')}
          </p>
        </section>
      )}
      {data.enabled &&
        permissions.map((which) => (
          <section key={which} className="account-region">
            <div className="account-preference-row">
              <span>{permissionText[which].label}</span>
              {data.permissions[which] === 'granted' ? (
                <span className="field-hint">{t('computerUse.allowed')}</span>
              ) : !mac ? (
                <span className="field-hint">{t('computerUse.notAvailable')}</span>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={busy}
                  onClick={() => void save(() => post<Status>(`${path}/permission`, { which }))}
                >
                  Allow
                </Button>
              )}
            </div>
            <p className="field-hint">
              {permissionText[which].hint}
              {mac && data.permissions[which] !== 'granted' && (
                <>
                  {
                    t('settings.computer.macosSteps')
                  }
                  {which === 'screen' &&
                    t('settings.computer.macosRestart')}
                </>
              )}
            </p>
          </section>
        ))}
      {data.keptOut.length > 0 && (
        <section className="account-region">
          <KeepOutList
            title={t('settings.computer.keptOut')}
            hint={t('settings.computer.keptOutHint')}
            items={data.keptOut}
            removeLabel={(bundle) => `Let Nod use ${bundle} again`}
            disabled={busy}
            onRemove={(bundle) =>
              void save(() =>
                api<Status>(`${path}/keep-out`, {
                  method: 'DELETE',
                  body: JSON.stringify({ bundle }),
                }),
              )
            }
          />
        </section>
      )}
      {error && <Notice onDismiss={() => setError('')}>{error}</Notice>}
    </>
  );
}
