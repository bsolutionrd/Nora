import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { SetupProgress } from '../../src/web/components/setup-progress';
import { PasswordInput } from '../../src/web/components/password-input';
import { Welcome, WelcomeNote } from '../../src/web/pages/onboarding/steps/welcome';
import { OnboardingFrame } from '../../src/web/pages/onboarding/frame';
import { startupMessage, type StartupStage } from '../../src/shared/desktop-startup';
import { initializeFocusVisibility } from '../../src/web/lib/focus';
import { useT } from '../../src/web/lib/i18n';
import { StartupFeedback, type StartupFeedbackDesktop } from './feedback';
import '../../src/web/theme.css';
import '../../src/web/components/motion.css';
import '../../src/web/components/setup-progress.css';
import '../../src/web/components/controls.css';
import '../../src/web/components/dialog.css';
import '../../src/web/components/data-sharing.css';
import '../../src/web/pages/onboarding/onboarding.css';
import '../../src/web/pages/onboarding/steps/welcome.css';

type RuntimeStatus = {
  phase?: string;
  stage?: StartupStage;
  message?: string;
  error?: string;
  details?: string;
  progress?: number;
  secondsLeft?: number;
  needsWsl?: boolean;
  needsStorage?: boolean;
  needsRuntimeArchive?: boolean;
  needsServerConnection?: boolean;
};

type Status = RuntimeStatus & {
  remote?: boolean;
  engineReady?: boolean;
  windowError?: string;
  unlockingKeys?: boolean;
  platform?: string;
  runtime?: RuntimeStatus;
};

type Preferences = {
  theme: 'system' | 'light' | 'dark';
  resolvedTheme?: 'light' | 'dark';
};

type WelcomeChoice = { usageData: boolean; continued: boolean };

type Desktop = StartupFeedbackDesktop & {
  ready?(): Promise<void>;
  getSettings(): Promise<{ welcome?: WelcomeChoice }>;
  saveSettings(change: { welcome: WelcomeChoice }): Promise<{ welcome?: WelcomeChoice }>;
  status(): Promise<Status>;
  getPreferences(): Promise<Preferences>;
  getConnection(): Promise<{ url: string }>;
  saveConnection(connection: { url: string; token: string } | null): Promise<void>;
  openConnectionSettings(): Promise<void>;
  closeConnectionSettings(): Promise<void>;
  continueOnboarding(): Promise<void>;
  prepare(options?: { retry: boolean }): Promise<Status>;
  warmup?(): Promise<void>;
  installWsl(): Promise<Status>;
  chooseComputerDirectory(): Promise<Status>;
  showStartupLog(): Promise<void>;
  importRuntime(): Promise<Status | undefined>;
  onStatus(listener: (status: Status) => void): (() => void) | undefined;
  onPreferences(listener: (preferences: Preferences) => void): (() => void) | undefined;
};

const desktop = (window as Window & { nodDesktop?: Desktop }).nodDesktop;
const parameters = new URLSearchParams(location.search);
const firstSetup = parameters.get('firstSetup') === 'true';
document.documentElement.dataset.theme = window.matchMedia?.('(prefers-color-scheme: dark)').matches
  ? 'dark'
  : 'light';

function applyPreferences(value: Preferences) {
  document.documentElement.dataset.theme =
    value.theme === 'system'
      ? value.resolvedTheme ||
        (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : value.theme;
}

function OnboardingSetup() {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  useEffect(() => {
    if (!desktop) return;
    let active = true;
    void desktop
      .getPreferences()
      .then((value) => {
        if (active) applyPreferences(value);
      })
      .catch(() => {});
    const unsubscribe = desktop.onPreferences(applyPreferences);
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);
  async function run(action: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('setup.onboarding.couldNotOpen'));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <>
      <div className="titlebar" aria-hidden="true" />
      <OnboardingFrame
        step="welcome"
        footer={
          <div className="setup-entry-actions">
            <button
              className="server-entry"
              type="button"
              disabled={busy || !desktop}
              onClick={() => void run(() => desktop!.closeConnectionSettings())}
            >
              {t('setup.onboarding.backToNora')}
            </button>
            <button
              className="server-entry"
              type="button"
              disabled={busy || !desktop}
              onClick={() => void run(() => desktop!.openConnectionSettings())}
            >
              {parameters.get('remote') === 'true'
                ? t('setup.onboarding.changeServer')
                : t('setup.onboarding.connectToServer')}
            </button>
          </div>
        }
      >
        <div className="ob-screen" inert={busy || !desktop} aria-busy={busy}>
          <Welcome
            arrived="forward"
            local={parameters.get('remote') !== 'true'}
            actionLabel={t('setup.onboarding.continueSetup')}
            onNext={() => {
              if (desktop) void run(() => desktop.continueOnboarding());
            }}
            onBack={() => {
              if (desktop) void run(() => desktop.closeConnectionSettings());
            }}
          />
        </div>
        {error && (
          <p className="ob-native-error" role="alert">
            {error}
          </p>
        )}
      </OnboardingFrame>
    </>
  );
}

function ConnectionSetup() {
  const t = useT();
  const [url, setUrl] = useState('');
  const [token, setToken] = useState('');
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  useEffect(() => {
    if (!desktop) return;
    let active = true;
    void Promise.all([desktop.getConnection(), desktop.getPreferences()])
      .then(([connection, preferences]) => {
        if (!active) return;
        setUrl(connection.url);
        setConnected(Boolean(connection.url));
        applyPreferences(preferences);
      })
      .catch(() => {
        if (active) setError(t('setup.connection.savedCouldNotOpen'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  async function connect(local = false) {
    if (!desktop || pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      await desktop.saveConnection(local ? null : { url, token });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('setup.connection.couldNotSave'));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <>
      <div className="titlebar" aria-hidden="true" />
      <main className="server-setup">
        <form
          className="server-form"
          onSubmit={(event) => {
            event.preventDefault();
            void connect();
          }}
        >
          <h1>{t('setup.connection.title')}</h1>
          <p>{t('setup.connection.subtitle')}</p>
          <label htmlFor="server-address">{t('setup.connection.serverAddress')}</label>
          <input
            id="server-address"
            type="url"
            placeholder="https://nod.example.com"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            autoComplete="url"
            spellCheck={false}
            required
            disabled={busy || loading}
          />
          <label htmlFor="server-token">{t('setup.connection.authToken')}</label>
          <PasswordInput
            id="server-token"
            revealLabel={t('setup.connection.authTokenReveal')}
            type="password"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            autoComplete="off"
            spellCheck={false}
            required
            disabled={busy || loading}
            aria-describedby="server-token-help"
          />
          <p id="server-token-help" className="server-help">
            {t('setup.connection.tokenHelp')}
          </p>
          {error && (
            <p className="server-error" role="alert">
              {error}
            </p>
          )}
          <button className="server-connect" type="submit" disabled={busy || loading}>
            {busy ? t('setup.connection.connecting') : t('setup.connection.connectAndRestart')}
          </button>
          <p className="server-help">{t('setup.connection.keptNote')}</p>
          <div className="server-actions">
            <button
              type="button"
              disabled={busy}
              onClick={() => void desktop?.closeConnectionSettings()}
            >
              {t('common.back')}
            </button>
            {connected && (
              <button type="button" disabled={busy || loading} onClick={() => void connect(true)}>
                {t('setup.connection.useThisComputer')}
              </button>
            )}
          </div>
        </form>
      </main>
    </>
  );
}

function Startup() {
  const t = useT();
  const [status, setStatus] = useState<Status>(() =>
    !desktop
      ? { phase: 'error', error: t('setup.startup.openNoraToFinish') }
      : parameters.has('unlocking')
        ? { phase: 'starting', unlockingKeys: true, platform: parameters.get('unlocking')! }
        : { phase: 'preparing' },
  );
  const [busy, setBusy] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [reportError, setReportError] = useState('');
  const [settingsError, setSettingsError] = useState('');
  const [welcome, setWelcome] = useState<WelcomeChoice | null>(null);
  const currentWelcome = useRef<WelcomeChoice | null>(null);
  const localChoiceSaved = useRef(false);
  const [welcomeStep, setWelcomeStep] = useState<'welcome' | 'waiting'>('welcome');
  const [handingOff, setHandingOff] = useState(false);
  const [welcomeError, setWelcomeError] = useState('');
  const pending = useRef(false);
  const recoveryPending = useRef(false);

  function acceptWelcome(choice: WelcomeChoice) {
    currentWelcome.current = choice;
    setWelcome(choice);
  }

  useEffect(() => {
    if (!desktop) return;
    let active = true;
    let receivedStatus = false;
    const stopStatus = desktop.onStatus((value) => {
      receivedStatus = true;
      if (active) setStatus(value);
    });
    const stopPreferences = desktop.onPreferences(applyPreferences);
    void desktop.status().then(
      (value) => {
        if (active && !receivedStatus) setStatus(value);
      },
      () => {
        if (active && !receivedStatus)
          setStatus({ phase: 'error', error: t('setup.startup.couldNotStart') });
      },
    );
    void Promise.all([desktop.getPreferences(), desktop.getSettings()])
      .then(([preferences, settings]) => {
        if (!active) return;
        applyPreferences(preferences);
        if (firstSetup) {
          localChoiceSaved.current = Boolean(settings.welcome);
          acceptWelcome(settings.welcome ?? { usageData: true, continued: false });
          void desktop.warmup?.().catch(() => {});
        }
      })
      .catch(() => {
        if (active) setSettingsError(t('setup.startup.settingsCouldNotOpen'));
      });
    return () => {
      active = false;
      stopStatus?.();
      stopPreferences?.();
    };
  }, []);

  useEffect(() => {
    if (
      welcomeStep !== 'waiting' ||
      !status.engineReady ||
      currentWelcome.current?.continued !== false
    )
      return;
    void saveWelcome({ ...currentWelcome.current, continued: true }).catch(() => {});
  }, [welcomeStep, status.engineReady]);

  async function run(action: () => Promise<Status | void>) {
    if (recoveryPending.current) return;
    recoveryPending.current = true;
    setRecovering(true);
    try {
      const value = await action();
      if (value) setStatus(value);
    } catch (cause) {
      setStatus((previous) => ({
        ...previous,
        phase: 'error',
        unlockingKeys: false,
        error: cause instanceof Error ? cause.message : t('setup.startup.couldNotStart'),
      }));
    } finally {
      recoveryPending.current = false;
      setRecovering(false);
    }
  }

  async function saveWelcome(choice: WelcomeChoice) {
    if (!desktop || pending.current) return;
    pending.current = true;
    setBusy(true);
    setWelcomeError('');
    if (choice.continued) setHandingOff(true);
    try {
      const saved = await desktop.saveSettings({ welcome: choice });
      localChoiceSaved.current = true;
      acceptWelcome(saved.welcome ?? choice);
      if (choice.continued) await desktop.prepare();
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : t('setup.startup.choiceCouldNotSave');
      setHandingOff(false);
      setWelcomeError(message);
      if (choice.continued) setStatus({ phase: 'error', error: message });
      throw cause;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  if (status.phase === 'updating')
    return (
      <>
        <div className="titlebar" aria-hidden="true" />
        <SetupProgress
          local={!status.remote}
          title={t('setup.startup.updatingNora')}
          description={t('setup.startup.reopensWhenDone')}
        />
      </>
    );

  if (
    firstSetup &&
    welcome &&
    welcomeStep !== 'waiting' &&
    (!welcome.continued ||
      (handingOff &&
        status.engineReady &&
        status.phase !== 'error' &&
        status.runtime?.phase !== 'error' &&
        !status.windowError))
  )
    return (
      <>
        <div className="titlebar" aria-hidden="true" />
        <OnboardingFrame
          step={welcomeStep}
          footer={
            <>
              <button
                className="server-entry"
                type="button"
                onClick={() => void desktop?.openConnectionSettings()}
              >
                {t('setup.onboarding.connectToServer')}
              </button>
              <WelcomeNote />
            </>
          }
        >
          <div className="ob-screen" inert={busy && !handingOff} aria-busy={busy || handingOff}>
            <Welcome
              local
              note={false}
              usageShared={welcome.usageData}
              traces={{ enabled: false, onChange: () => Promise.resolve() }}
              arrived="forward"
              onBack={() => {}}
              onNext={() =>
                void run(async () => {
                  if (!currentWelcome.current) return;
                  await saveWelcome({ ...currentWelcome.current, continued: false });
                  setWelcomeStep('waiting');
                  return desktop?.prepare();
                })
              }
            />
          </div>
          {welcomeError && (
            <p className="ob-native-error" role="alert">
              {welcomeError}
            </p>
          )}
        </OnboardingFrame>
      </>
    );

  const runtime = status.runtime;
  const failure: RuntimeStatus | undefined = settingsError
    ? { phase: 'error', error: settingsError }
    : status.windowError
      ? { phase: 'error', error: status.windowError }
      : status.phase === 'error' || status.error
        ? status
        : runtime?.phase === 'error'
          ? runtime
          : undefined;
  const active =
    runtime && runtime.phase !== 'ready' && !['starting', 'ready'].includes(status.phase || '')
      ? runtime
      : status;
  const unlocking = status.unlockingKeys && !failure;
  const working = busy || recovering;
  const error =
    !working && failure
      ? failure.error || failure.message || t('setup.startup.couldNotStart')
      : undefined;
  const progress =
    !failure &&
    !unlocking &&
    Number.isFinite(active.progress) &&
    active.progress! >= 0 &&
    active.progress! <= 1
      ? active.progress
      : undefined;
  const description = unlocking
    ? status.platform === 'darwin'
      ? t('setup.startup.macKeychain')
      : t('setup.startup.systemStorage')
    : working
      ? firstSetup
        ? t('setup.startup.preparingWorkspace')
        : t('setup.startup.openingWorkspace')
      : error
        ? t('onboarding.setup.progressSaved')
        : active.message ||
          (firstSetup
            ? t('setup.startup.preparingWorkspace')
            : t('setup.startup.openingWorkspace'));

  const retry = () =>
    run(async () => {
      if (!desktop) return;
      if (failure?.needsServerConnection) {
        await desktop.openConnectionSettings();
        return;
      }
      if (settingsError || (firstSetup && !welcome)) {
        const [preferences, settings] = await Promise.all([
          desktop.getPreferences(),
          desktop.getSettings(),
        ]);
        applyPreferences(preferences);
        if (firstSetup) {
          localChoiceSaved.current = Boolean(settings.welcome);
          acceptWelcome(settings.welcome ?? { usageData: true, continued: false });
        }
        setSettingsError('');
      }
      if (firstSetup && !localChoiceSaved.current) return;
      return desktop.prepare({ retry: true });
    });

  return (
    <>
      <div className="titlebar" aria-hidden="true" />
      <SetupProgress
        local={!status.remote}
        footer={
          <button
            className="server-entry"
            type="button"
            onClick={() => void desktop?.openConnectionSettings()}
          >
            {t('setup.onboarding.connectToServer')}
          </button>
        }
        title={
          error
            ? t('setup.startup.needsAnotherTry')
            : status.remote
              ? t('setup.startup.connectingToServer')
              : active.message || startupMessage(active.stage)
        }
        description={unlocking || error ? description : undefined}
        error={error}
        details={error ? failure?.details : undefined}
        progress={progress}
        secondsLeft={progress === undefined ? undefined : active.secondsLeft}
      >
        {failure && desktop && (
          <div className="recovery-actions">
            <button type="button" disabled={working} onClick={() => void retry()}>
              {working
                ? t('setup.startup.tryingAgain')
                : failure.needsServerConnection
                  ? t('setup.startup.reconnectToServer')
                  : t('common.tryAgain')}
            </button>
            {!failure.needsServerConnection && (
              <button
                type="button"
                disabled={working}
                onClick={() => {
                  setReportError('');
                  void desktop
                    .openStartupFeedback()
                    .catch((cause) =>
                      setReportError(
                        cause instanceof Error
                          ? cause.message
                          : t('setup.startup.reportFormCouldNotOpen'),
                      ),
                    );
                }}
              >
                {t('setup.startup.reportBug')}
              </button>
            )}
            <button
              type="button"
              disabled={working}
              onClick={() => void run(() => desktop.showStartupLog())}
            >
              {t('setup.startup.showStartupLog')}
            </button>
            {(failure.needsWsl || runtime?.needsWsl) && (
              <button
                type="button"
                disabled={working}
                onClick={() => void run(() => desktop.installWsl())}
              >
                {t('setup.startup.installWsl')}
              </button>
            )}
            {(failure.needsStorage || runtime?.needsStorage) && (
              <button
                type="button"
                disabled={working}
                onClick={() => void run(() => desktop.chooseComputerDirectory())}
              >
                {t('setup.startup.chooseFolder')}
              </button>
            )}
            {(failure.needsRuntimeArchive || runtime?.needsRuntimeArchive) && (
              <button
                type="button"
                disabled={working}
                onClick={() =>
                  void run(async () => {
                    const result = await desktop.importRuntime();
                    return result?.runtime?.phase === 'ready' ? desktop.prepare() : result;
                  })
                }
              >
                {t('setup.startup.chooseRuntimeFile')}
              </button>
            )}
          </div>
        )}
        {reportError && (
          <p className="ob-native-error" role="alert">
            {reportError}
          </p>
        )}
      </SetupProgress>
    </>
  );
}

function Setup() {
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  useEffect(() => {
    void desktop?.ready?.();
    return desktop?.onStartupFeedback?.(() => setFeedbackOpen(true));
  }, []);
  const page =
    parameters.get('server') === 'true' ? (
      <ConnectionSetup />
    ) : parameters.get('onboarding') === 'true' ? (
      <OnboardingSetup />
    ) : (
      <Startup />
    );
  return (
    <>
      {page}
      {feedbackOpen && desktop && (
        <StartupFeedback desktop={desktop} onClose={() => setFeedbackOpen(false)} />
      )}
    </>
  );
}

initializeFocusVisibility();
createRoot(document.getElementById('root')!).render(<Setup />);
