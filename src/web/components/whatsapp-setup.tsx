import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import type { ChannelLinkStatus, ChannelSetupSummary } from '../../shared/contracts';
import { api, errorMessage } from '../lib/api';
import { Button, Checkbox, Notice } from './ui';
import { useT } from '../lib/i18n';

export function WhatsAppSetup({
  setup,
  busy,
  ready,
  error,
  onSave,
  onRefresh,
  onCloud,
  onDone,
  onDisconnect,
  onPhone,
}: {
  setup?: ChannelSetupSummary;
  busy: boolean;
  ready: boolean;
  error: string;
  onSave(input: { mode: 'linked'; policyConfirmed: true }): Promise<boolean>;
  onRefresh(): Promise<unknown>;
  onCloud?(): void;
  onDone(): void;
  onDisconnect?(): void;
  onPhone?(): Promise<string | null>;
}) {
  const t = useT();
  const [policy, setPolicy] = useState(false);
  const [phoneUrl, setPhoneUrl] = useState<string | null>(null);
  const [link, setLink] = useState<ChannelLinkStatus>();
  const [failure, setFailure] = useState('');
  const [restarting, setRestarting] = useState(false);
  const currentLink = useRef<ChannelLinkStatus | undefined>(undefined);
  const visible = useRef(false);
  const restartPending = useRef(false);
  const revision = useRef(0);
  const saved = Boolean(setup?.enabled && setup.mode === 'linked');
  async function cancel(link?: ChannelLinkStatus) {
    if (setup?.managed) return;
    if (!link?.pairingId || link.state === 'connected') return;
    await api('/api/channel-settings/whatsapp/pairing', {
      method: 'DELETE',
      body: JSON.stringify({ pairingId: link.pairingId }),
    })
      .then(() => onRefresh())
      .catch(() => {});
  }
  useEffect(() => {
    if (!saved) return;
    visible.current = true;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      const version = revision.current;
      try {
        if (restartPending.current) return;
        const next = await api<ChannelLinkStatus>('/api/channel-settings/whatsapp/pairing', {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]),
          cache: 'no-store',
        });
        if (controller.signal.aborted || restartPending.current || version !== revision.current)
          return;
        setLink(next);
        setFailure('');
        if (next.state === 'connected' && currentLink.current?.state !== 'connected')
          void onRefresh();
        currentLink.current = next;
      } catch (cause) {
        if (!controller.signal.aborted && !restartPending.current && version === revision.current) {
          setLink((current) => (current ? { ...current, qr: undefined } : current));
          setFailure(errorMessage(cause));
        }
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(() => void poll(), 2000);
      }
    }
    void poll();
    return () => {
      visible.current = false;
      controller.abort();
      clearTimeout(timer);
      void cancel(currentLink.current);
    };
  }, [saved]);

  useEffect(() => {
    const expiresAt = link?.expiresAt;
    if (!link?.qr || !expiresAt) return;
    const timer = setTimeout(
      () => {
        setLink((current) =>
          current?.expiresAt === expiresAt ? { ...current, qr: undefined } : current,
        );
      },
      Math.max(0, Date.parse(expiresAt) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [link?.qr, link?.expiresAt]);

  async function restart() {
    const pairingId = currentLink.current?.pairingId;
    if (busy || restartPending.current || !pairingId) return;
    restartPending.current = true;
    revision.current++;
    setRestarting(true);
    setLink((current) => (current ? { ...current, qr: undefined } : current));
    try {
      const next = await api<ChannelLinkStatus>('/api/channel-settings/whatsapp/pairing', {
        method: 'POST',
        body: JSON.stringify({ pairingId }),
      });
      currentLink.current = next;
      if (!visible.current) {
        await cancel(next);
        return;
      }
      setLink(next);
      setFailure('');
      await onRefresh();
    } catch (cause) {
      if (visible.current) setFailure(errorMessage(cause));
    } finally {
      restartPending.current = false;
      if (visible.current) setRestarting(false);
    }
  }

  const state = link?.state ?? setup?.connectionState ?? 'connecting';
  const hasAccount = state === 'connected' || Boolean(link?.accountHandle || setup?.accountHandle);
  const canRestart = state === 'failed' || state === 'expired' || state === 'logged_out';
  const linkedNumber = (link?.accountHandle ?? setup?.accountHandle)?.replace(/^\+/, '');
  const chatUrl =
    linkedNumber && /^\d{7,15}$/.test(linkedNumber) ? `https://wa.me/${linkedNumber}` : undefined;
  const waitingPhone = Boolean(
    setup?.pairingExpiresAt && Date.parse(setup.pairingExpiresAt) > Date.now(),
  );
  return (
    <div className="channel-wizard-step" data-analytics-private>
      {(error || failure) && <Notice>{error || failure}</Notice>}
      {!saved ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (policy) void onSave({ mode: 'linked', policyConfirmed: true });
          }}
        >
          <p>
            {t('channels.wa.scanCode').split('{msg}')[0]}
            <strong>{t('channels.wa.messageYourself')}</strong>
            {t('channels.wa.scanCode').split('{msg}')[1]}
          </p>
          <p>{t('channels.wa.unofficialNote')}</p>
          <label className="channel-policy">
            <Checkbox
              checked={policy}
              required
              disabled={busy}
              onChange={(event) => setPolicy(event.target.checked)}
            />
            <span>
              {t('channels.wa.policyUnderstand').split('{terms}')[0]}
              <a
                href="https://www.whatsapp.com/legal/terms-of-service"
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('channels.wa.termsLink')}
              </a>
              {t('channels.wa.policyUnderstand').split('{terms}')[1]}
            </span>
          </label>
          <div className="channel-wizard-actions">
            <Button type="submit" disabled={busy || !ready || !policy}>
              {busy ? t('channels.wa.preparing') : t('channels.wa.showQr')}
            </Button>
          </div>
          {onCloud && (
            <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={onCloud}>
              {t('channels.wa.useCloud')}
            </Button>
          )}
        </form>
      ) : (
        <>
          <div className="whatsapp-setup-status" role="status" aria-live="polite">
            {state === 'connected' ? (
              <>
                <div className="whatsapp-connected-identity">
                  <strong>
                    {link?.accountName || setup?.accountName || t('channels.wa.yourAccount')}
                  </strong>
                  {(link?.accountHandle || setup?.accountHandle) && (
                    <span>{link?.accountHandle || setup?.accountHandle}</span>
                  )}
                </div>
                <p>
                  {chatUrl ? (
                    <a
                      className="channel-external-link"
                      href={chatUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >{t('channels.wa.openWhatsapp')}</a>
                  ) : (
                    t('channels.wa.openWhatsapp')
                  )}
                  {t('channels.wa.selectYourself').split('{msg}')[0]}
                  <strong>{t('channels.wa.messageYourself')}</strong>
                  {t('channels.wa.selectYourself').split('{msg}')[1]}
                </p>
                {phoneUrl && waitingPhone ? (
                  <div className="whatsapp-setup-phone">
                    <div className="whatsapp-setup-qr">
                      <QRCodeSVG
                        value={phoneUrl}
                        size={152}
                        marginSize={4}
                        level="M"
                        title={t('channels.wa.openOtherPhone')}
                      />
                    </div>
                    <p>{t('channels.wa.scanOtherPhone')}</p>
                  </div>
                ) : (
                  <>
                    {setup?.pairedUser && (
                      <p>{t('channels.wa.alsoFrom', { user: setup.pairedUser })}</p>
                    )}
                    {onPhone && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        onClick={async () => setPhoneUrl(await onPhone())}
                      >
                        {t('channels.wa.writeOtherPhone')}
                      </Button>
                    )}
                  </>
                )}
              </>
            ) : state === 'awaiting_scan' ? (
              <>
                <p>
                  {t('channels.wa.openSettings').split('{path}')[0]}
                  <strong>{t('channels.wa.settingsPath')}</strong>
                  {t('channels.wa.openSettings').split('{path}')[1]}
                </p>
                {link?.qr && link.expiresAt && Date.parse(link.expiresAt) > Date.now() ? (
                  <div className="whatsapp-setup-qr">
                    <QRCodeSVG
                      value={link.qr}
                      size={196}
                      marginSize={4}
                      level="M"
                      title={t('channels.wa.linkTitle')}
                    />
                  </div>
                ) : (
                  <p>{t('channels.wa.waitingQr')}</p>
                )}
              </>
            ) : state === 'connecting' || state === 'disconnected' ? (
              <p>
                {state === 'connecting'
                  ? t('channels.wa.connecting')
                  : (link?.error ?? t('channels.wa.disconnected'))}
              </p>
            ) : (
              <Notice>
                {link?.error ??
                  (state === 'expired'
                    ? t('channels.wa.qrExpired')
                    : state === 'logged_out'
                      ? t('channels.wa.signedOut')
                      : t('channels.wa.couldNotConnect'))}
              </Notice>
            )}
          </div>
          {!hasAccount && link?.pairingId && !canRestart && (
            <p className="whatsapp-setup-hint">{t('channels.wa.closingCancels')}</p>
          )}
          {(hasAccount || canRestart) && (
            <div className="channel-wizard-actions">
              {hasAccount && onDisconnect && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={busy || restarting}
                  onClick={onDisconnect}
                >
                  {t('channels.disconnect')}
                </Button>
              )}
              {state === 'connected' && (
                <Button type="button" onClick={onDone}>
                  {t('common.done')}
                </Button>
              )}
              {canRestart && (
                <Button
                  type="button"
                  onClick={() => void restart()}
                  disabled={busy || restarting || !link?.pairingId}
                >
                  {restarting ? t('channels.wa.preparing') : t('channels.wa.startAgain')}
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
