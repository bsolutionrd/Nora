import { useEffect, useState } from 'react';
import { ArrowUp } from './icons';
import { Button } from './ui';
import {
  desktopUpdateStatus,
  downloadDesktopUpdate,
  dismissDesktopUpdate,
  restartDesktopUpdate,
  retryDesktopUpdate,
  subscribeDesktopUpdateStatus,
  type DesktopUpdateStatus,
} from '../lib/desktop';
import { useT } from '../lib/i18n';

export function DesktopUpdateToast() {
  const t = useT();
  const [status, setStatus] = useState<DesktopUpdateStatus>();
  const [restarting, setRestarting] = useState(false);
  const [failed, setFailed] = useState<{ key: string; message: string }>();
  const failure = status?.failure?.dismissed ? undefined : status?.failure;
  const statusKey = `${failure?.id ?? ''}:${status?.readyVersion ?? ''}`;

  useEffect(() => {
    let received = false;
    const unsubscribe = subscribeDesktopUpdateStatus((value) => {
      received = true;
      setStatus(value);
    });
    void desktopUpdateStatus()
      ?.then((value) => {
        if (!received) setStatus(value);
      })
      .catch(() => {});
    return unsubscribe;
  }, []);

  const version = status?.readyVersion ?? '';
  if (!status || (!failure && (!version || version === status.dismissedVersion))) return null;
  const title = failure
    ? {
        checking: t('update.checkFailed'),
        preparing: t('update.prepareFailed'),
        downloading: t('update.downloadFailed'),
        restart: t('update.restartFailed'),
      }[failure.phase]
    : t('update.readyVersion', { version });

  return (
    <aside className="desktop-update-toast" role="status" aria-label={t('update.title')}>
      <span className="desktop-update-toast-icon" aria-hidden="true">
        <ArrowUp size={14} />
      </span>
      <div className="desktop-update-toast-content">
        <strong>{title}</strong>
        {failure ? (
          <>
            <p role="alert">{failure.message}</p>
            <p>{t('update.keepUsing')}</p>
          </>
        ) : (
          <p>
            {t('update.willUpdate')}{' '}
            <a
              href={`https://github.com/n8n-io/nod/releases/tag/nod-v${encodeURIComponent(version)}`}
              target="_blank"
              rel="noreferrer"
            >
              {t('update.releaseNotes')}
            </a>
          </p>
        )}
        {failed?.key === statusKey && <p role="alert">{failed.message}</p>}
        <div className="desktop-update-toast-actions">
          <Button
            type="button"
            size="sm"
            disabled={restarting || status.checking || (!failure && status.phase !== 'ready')}
            onClick={() => {
              setRestarting(true);
              setFailed(undefined);
              void (failure ? retryDesktopUpdate(failure.id) : restartDesktopUpdate())
                .catch((error) => setFailed({ key: statusKey, message: error.message }))
                .finally(() => setRestarting(false));
            }}
          >
            {restarting
              ? t('update.pleaseWait')
              : failure
                ? failure.phase === 'restart'
                  ? t('update.retryRestart')
                  : t('common.tryAgain')
                : t('update.restart')}
          </Button>
          {failure && (
            <Button asChild variant="outline" size="sm">
              <a
                href="https://nod.n8n.io/docs/get-started/install-desktop/"
                target="_blank"
                rel="noreferrer"
                onClick={(event) => {
                  event.preventDefault();
                  void downloadDesktopUpdate().catch((error) =>
                    setFailed({ key: statusKey, message: error.message }),
                  );
                }}
              >
                {t('update.downloadNora')}
              </a>
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={restarting}
            onClick={() => {
              setFailed(undefined);
              void dismissDesktopUpdate(failure ? failure.id : version).catch((error) =>
                setFailed({ key: statusKey, message: error.message }),
              );
            }}
          >
            {failure ? t('update.dismiss') : t('update.later')}
          </Button>
        </div>
      </div>
    </aside>
  );
}
