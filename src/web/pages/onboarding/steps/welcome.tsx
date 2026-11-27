import { useEffect, type CSSProperties } from 'react';
import { DataSharing } from '../../../components/data-sharing';
import { LockKeyhole, MousePointerClick, ShieldCheck, Sparkles } from '../../../components/icons';
import { NodGlyph } from '../../../components/motion';
import { Button } from '../../../components/ui';
import { appPages } from '../../../../shared/app-links';
import { desktopRuntimeAvailable } from '../../../lib/desktop';
import { useT } from '../../../lib/i18n';
import { legalLinks } from '../../../../shared/onboarding';
import type { StepProps } from '..';

export function Welcome({
  onNext,
  usageShared,
  traces,
  actionLabel,
  local = desktopRuntimeAvailable() ||
    ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname),
  note = true,
}: StepProps & { actionLabel?: string; local?: boolean; note?: boolean }) {
  const t = useT();
  const differentiators = [
    {
      icon: MousePointerClick,
      title: t('onboarding.welcome.getsTasksDone.title'),
      text: t('onboarding.welcome.getsTasksDone.text'),
    },
    {
      icon: Sparkles,
      title: t('onboarding.welcome.worksProactively.title'),
      text: t('onboarding.welcome.worksProactively.text', {
        settings: appPages['/settings/notifications'],
      }),
    },
    {
      icon: LockKeyhole,
      title: t('onboarding.welcome.runsOn.title', {
        place: t(
          local ? 'onboarding.welcome.runsOn.computer' : 'onboarding.welcome.runsOn.server',
        ),
      }),
      text: t('onboarding.welcome.runsOn.text'),
    },
    {
      icon: ShieldCheck,
      title: t('onboarding.welcome.keepsYouInControl.title'),
      text: t('onboarding.welcome.keepsYouInControl.text'),
    },
  ];
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      const surface =
        event.target === document.body || event.target === document.querySelector('.ob-main');
      if (event.key !== 'Enter' || !surface || event.repeat) return;
      onNext();
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [onNext]);

  return (
    <section className="ob-step ob-welcome">
      <div className="ob-welcome-content">
        <h1 className="ob-welcome-wordmark" aria-label="Nora">
          <NodGlyph size={48} mode="bounce" className="ob-welcome-mark" />
          <span aria-hidden="true">Nora</span>
        </h1>
        <p className="ob-welcome-copy">{t('onboarding.welcome.tagline')}</p>
        <ul className="ob-welcome-points">
          {differentiators.map(({ icon: Icon, title, text }, index) => (
            <li
              key={title}
              className="ob-welcome-point"
              style={{ '--point-delay': `${200 + index * 90}ms` } as CSSProperties}
            >
              <span className="ob-welcome-point-icon" aria-hidden="true">
                <Icon size={18} />
              </span>
              <span>
                <strong>{title}</strong>
                <span>{text}</span>
              </span>
            </li>
          ))}
        </ul>
        {usageShared && (
          <p className="ob-welcome-usage">
            {t('onboarding.welcome.usageNote')}
            <br />
            <DataSharing className="ob-link" usage traces={traces?.enabled} />
          </p>
        )}
        <Button onClick={onNext}>{actionLabel ?? t('onboarding.welcome.getStarted')}</Button>
      </div>
      {note && <WelcomeNote />}
    </section>
  );
}

export function WelcomeNote() {
  const t = useT();
  return (
    <p className="ob-welcome-note">
      {t('onboarding.welcome.previewNote')}
      <br />
      <a className="ob-link" href={legalLinks.terms} target="_blank" rel="noreferrer">
        {t('onboarding.welcome.terms')}
      </a>
      {' · '}
      <a className="ob-link" href={legalLinks.privacy} target="_blank" rel="noreferrer">
        {t('onboarding.welcome.privacyPolicy')}
      </a>
    </p>
  );
}
