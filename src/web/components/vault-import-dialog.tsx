import { useRef, useState } from 'react';
import type { VaultImportResult } from '../../shared/contracts';
import { parsePasswordCsv, type ImportedLogin } from '../../shared/password-import';
import { api, errorMessage } from '../lib/api';
import { formatNumber } from '../lib/date-format';
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle, Notice } from './ui';
import { useT } from '../lib/i18n';

type TranslateFn = (key: string, vars?: Record<string, string | number>) => string;
function logins(count: number, t: TranslateFn) {
  return count === 1
    ? t('vault.importOne')
    : t('vault.importMany', { count: formatNumber(count) });
}

export function VaultImportDialog({
  open,
  onOpenChange,
  onImported,
}: {
  open: boolean;
  onOpenChange(open: boolean): void;
  onImported(): void;
}) {
  const t = useT();
  const [file, setFile] = useState<{
    name: string;
    logins: ImportedLogin[];
    unreadable: number;
    unusableKeys: number;
  } | null>(null);
  const [unreadable, setUnreadable] = useState(0);
  const [result, setResult] = useState<VaultImportResult | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const reading = useRef(0);

  function close(next: boolean) {
    if (busy) return;
    if (!next) {
      reading.current++;
      setFile(null);
      setResult(null);
      setUnreadable(0);
      setError('');
    }
    onOpenChange(next);
  }

  async function choose(chosen: File | undefined) {
    const generation = ++reading.current;
    setFile(null);
    setError('');
    if (!chosen) return;
    try {
      const text = await chosen.text();
      if (generation !== reading.current) return;
      setFile({ name: chosen.name, ...parsePasswordCsv(text) });
    } catch (cause) {
      if (generation === reading.current) setError(errorMessage(cause));
    }
  }

  async function submit() {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      setResult(
        await api<VaultImportResult>('/api/vault/import', {
          method: 'POST',
          body: JSON.stringify({ logins: file.logins }),
        }),
      );
      setUnreadable(file.unreadable);
      setFile(null);
      onImported();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="vault-dialog">
        <DialogTitle>Import passwords</DialogTitle>
        {result ? (
          <>
            <DialogDescription>
              {[
                t('vault.importedCount', { count: logins(result.imported, t) }),
                result.existing ? t('vault.alreadySaved', { count: formatNumber(result.existing) }) : '',
                result.skipped + unreadable
                  ? t('vault.skippedCount', { count: formatNumber(result.skipped + unreadable) })
                  : '',
                result.authenticatorKeys
                  ? t('vault.withAuthCodes', { count: formatNumber(result.authenticatorKeys) })
                  : '',
              ]
                .filter(Boolean)
                .join(' · ')}
              . {t('vault.deleteExport')}
            </DialogDescription>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                close(false);
              }}
            >
              <Button type="submit" autoFocus>
                {t('vault.done')}
              </Button>
            </form>
          </>
        ) : (
          <>
            <DialogDescription>{t('vault.importIntro')}</DialogDescription>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void submit();
              }}
            >
              <Button asChild variant="outline">
                <label className="vault-import-file">
                  {file ? file.name : t('vault.chooseFile')}
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(event) => void choose(event.target.files?.[0])}
                  />
                </label>
              </Button>
              {file && (
                <p>
                  {[
                    file.logins.length ? logins(file.logins.length, t) : t('vault.noLoginsInFile'),
                    file.unreadable ? t('vault.cantRead', { count: formatNumber(file.unreadable) }) : '',
                    file.unusableKeys
                      ? t('vault.unusableKeys', { count: formatNumber(file.unusableKeys) })
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
              {error && <Notice>{error}</Notice>}
              <Button type="submit" disabled={!file?.logins.length || busy}>
                {t('vault.importBtn')}
              </Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
