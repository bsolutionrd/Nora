import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link2 } from './icons';
import { api, errorMessage } from '../lib/api';
import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Field,
  Input,
  Notice,
} from './ui';
import { useT } from '../lib/i18n';

export function ManualMcpDialog({
  onClose,
  onCreated,
  returnFocus,
}: {
  onClose(): void;
  onCreated(id: string): void;
  returnFocus(): HTMLElement | null;
}) {
  const t = useT();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [auth, setAuth] = useState('oauth');
  const [clientIdRequired, setClientIdRequired] = useState(false);
  const request = useRef<AbortController | null>(null);
  const continuing = useRef(false);
  useEffect(() => () => request.current?.abort(), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current) return;
    const values = new FormData(event.currentTarget);
    const controller = new AbortController();
    request.current = controller;
    setSaving(true);
    setError('');
    try {
      const result = await api<{ id: string }>('/api/apps/mcp', {
        method: 'POST',
        body: JSON.stringify({
          ...Object.fromEntries(values),
          ...(auth === 'oauth' && clientIdRequired ? { clientIdRequired: true } : {}),
        }),
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      continuing.current = true;
      onCreated(result.id);
    } catch (cause) {
      if (!controller.signal.aborted) setError(errorMessage(cause));
    } finally {
      if (request.current === controller) request.current = null;
      if (!controller.signal.aborted) setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent
        className="app-discovery-dialog"
        aria-busy={saving}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (!continuing.current) returnFocus()?.focus({ preventScroll: true });
        }}
      >
        <div className="app-discovery-heading">
          <span className="app-discovery-logo">
            <Link2 size={24} aria-hidden="true" />
          </span>
          <div>
            <DialogTitle>{t('apps.manualMcp.connectTitle')}</DialogTitle>
            <DialogDescription>{t('apps.manualMcp.addServer')}</DialogDescription>
          </div>
        </div>
        <form onSubmit={(event) => void submit(event)} autoComplete="off">
          <Field label={t('common.name')}>
            <Input
              name="name"
              placeholder={t('apps.manualMcp.myWorkspace')}
              required
              maxLength={80}
              disabled={saving}
            />
          </Field>
          <Field label={t('apps.manualMcp.serverUrl')}>
            <Input
              name="endpoint"
              placeholder="https://example.com/mcp"
              required
              maxLength={2048}
              spellCheck={false}
              disabled={saving}
            />
          </Field>
          <Field label={t('apps.manualMcp.authentication')}>
            <select
              className="input"
              name="auth"
              value={auth}
              onChange={(event) => setAuth(event.target.value)}
              disabled={saving}
            >
              <option value="oauth">{t('apps.manualMcp.signInBrowser')}</option>
              <option value="bearer">{t('apps.manualMcp.accessToken')}</option>
              <option value="x-api-key">{t('apps.manualMcp.apiKey')}</option>
            </select>
          </Field>
          {auth === 'oauth' && (
            <label className="app-discovery-client">
              <Checkbox
                checked={clientIdRequired}
                onChange={(event) => setClientIdRequired(event.target.checked)}
                disabled={saving}
              />
              <span>{t('apps.manualMcp.requiresClientId')}</span>
            </label>
          )}
          {error && <Notice>{error}</Notice>}
          <Button type="submit" disabled={saving}>
            {saving ? t('apps.manualMcp.checking') : t('common.continue')}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
