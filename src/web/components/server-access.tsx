import { useState, type FormEvent } from 'react';
import { apiResponse, responseError } from '../lib/api';
import { NodGlyph } from './motion';
import { Button, Field, Input, Notice } from './ui';
import { useT } from '../lib/i18n';
import { t as tNow } from '../lib/i18n';

export function ServerAccess({ onConnected }: { onConnected(): Promise<boolean> }) {
  const t = useT();
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function connect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !key.trim()) return;
    setBusy(true);
    setError('');
    try {
      const response = await apiResponse('/api/access', {
        method: 'POST',
        redirect: 'error',
        body: JSON.stringify({ key: key.trim() }),
      });
      if (!response.ok) {
        const { message } = await responseError(response);
        setError(
          response.status === 401
            ? t('server.checkToken')
            : `Could not connect (HTTP ${response.status}): ${message.length > 200 ? `${message.slice(0, 199)}…` : message}`,
        );
        return;
      }
      if (!(await onConnected())) throw new Error(tNow('server.sessionNotOpened'));
      setKey('');
    } catch {
      setError(tNow('server.couldNotConnect'));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="server-access-page">
      <form
        className="server-access"
        aria-labelledby="server-access-title"
        onSubmit={(event) => void connect(event)}
      >
        <header className="server-access-header">
          <NodGlyph size={72} mode="still" />
          <h1 id="server-access-title">{t('server.connectTitle')}</h1>
          <p>{t('server.enterToken')}</p>
        </header>
        <Field label={t('server.authToken')}>
          <Input
            type="password"
            autoComplete="current-password"
            name="token"
            value={key}
            onChange={(event) => setKey(event.target.value)}
            required
            disabled={busy}
          />
        </Field>
        {error && <Notice>{error}</Notice>}
        <Button type="submit" disabled={busy || !key.trim()}>
          {busy ? t('common.connecting') : t('apps.connect')}
        </Button>
        <p className="server-access-note">
          {t('server.staysOnServer')}
        </p>
      </form>
    </main>
  );
}
