import { useState } from 'react';
import { RotateCcw } from './icons';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Notice,
} from './ui';
import { Tooltip } from './tooltip';
import { errorMessage } from '../lib/api';
import { useT } from '../lib/i18n';

export function ResetChat({ onReset }: { onReset(): Promise<unknown> }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function reset() {
    setBusy(true);
    setError('');
    try {
      await onReset();
      setOpen(false);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open={open} onOpenChange={(value) => !busy && setOpen(value)}>
      <Tooltip content={t('chat.resetChat')}>
        <DialogTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={t('chat.resetChat')} onClick={() => setError('')}>
            <RotateCcw size={16} />
          </Button>
        </DialogTrigger>
      </Tooltip>
      <DialogContent className="delete-plan-dialog">
        <DialogTitle>{t('resetChat.title')}</DialogTitle>
        <DialogDescription>
          {t('resetChat.description')}
          <span>
            {t('resetChat.note')}
          </span>
        </DialogDescription>
        {error && <Notice kind="error">{error}</Notice>}
        <div className="delete-plan-actions">
          <Button variant="ghost" disabled={busy} onClick={() => setOpen(false)}>
            {t('common.cancel')}
          </Button>
          <Button variant="destructive" disabled={busy} onClick={() => void reset()}>
            {busy ? 'Resetting…' : t('chat.resetChat')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
