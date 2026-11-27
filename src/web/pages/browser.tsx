import { Monitor } from '../components/icons';
import { BrowserScreen } from '../components/browser-screen';
import { Loading, Notice } from '../components/ui';
import { useBrowserState } from '../hooks/use-browser-state';
import { useT } from '../lib/i18n';

export function BrowserWindow() {
  const t = useT();
  const { data, error, browserStopped } = useBrowserState();
  return (
    <main className="browser-window">
      <header className="browser-window-heading">
        <div>
          <Monitor size={24} />
          <h1>{t('browser.title')}</h1>
        </div>
      </header>
      {error && <Notice>{error}</Notice>}
      {!data && !error && <Loading label={t('browser.opening')} />}
      <BrowserScreen data={data} onStopped={browserStopped} />
    </main>
  );
}
