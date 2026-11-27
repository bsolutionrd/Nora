import { useEffect, useState } from 'react';
import { Button } from './ui';
import {
  chooseDesktopComputerFolder,
  desktopStatus,
  importDesktopRuntime,
  installDesktopWsl,
  retryDesktopComputer,
  subscribeDesktopStatus,
  type DesktopStatus,
} from '../lib/desktop';
import { useT } from '../lib/i18n';

export function ComputerNotice() {
  const t = useT();
  const [status, setStatus] = useState<DesktopStatus>();
  const [dismissed, setDismissed] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string>();

  useEffect(() => {
    let received = false;
    const unsubscribe = subscribeDesktopStatus((value) => {
      received = true;
      setStatus(value);
    });
    void desktopStatus()
      ?.then((value) => {
        if (!received) setStatus(value);
      })
      .catch(() => {});
    return unsubscribe;
  }, []);

  const runtime = status?.runtime;
  const message = runtime?.message ?? '';
  if (status?.phase !== 'ready' || runtime?.phase !== 'error' || dismissed === message) return null;

  const [label, action] = runtime.needsWsl
    ? [t('setup.startup.installWsl'), installDesktopWsl]
    : runtime.needsStorage
      ? [t('setup.startup.chooseFolder'), chooseDesktopComputerFolder]
      : runtime.needsRuntimeArchive
        ? [t('computerNotice.chooseRuntime'), importDesktopRuntime]
        : [t('common.tryAgain'), retryDesktopComputer];

  const act = (action: () => Promise<unknown>) => {
    setBusy(true);
    setFailed(undefined);
    void action()
      .catch((error: Error) => setFailed(error.message))
      .finally(() => setBusy(false));
  };

  return (
    <aside className="desktop-update-toast" role="status" aria-label={t('computerNotice.privateComputer')}>
      <div className="desktop-update-toast-content">
        <strong>{t('computerNotice.browserUnavailable')}</strong>
        <p role="alert">{message}</p>
        <p>{t('computerNotice.chatKeepsWorking')}</p>
        {failed && <p role="alert">{failed}</p>}
        <div className="desktop-update-toast-actions">
          <Button type="button" size="sm" disabled={busy} onClick={() => act(action)}>
            {busy ? t('computerNotice.pleaseWait') : label}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => setDismissed(message)}
          >
            {t('apps.signIn.notNow')}
          </Button>
        </div>
      </div>
    </aside>
  );
}
