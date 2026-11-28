import type { ReactNode, Ref } from 'react';
import { Bug } from '../../components/icons';
import { onboardingSteps, type OnboardingStep } from '../../../shared/onboarding';
import { NoraLogo } from '../../components/motion';
import { Button } from '../../components/ui';
import { useT } from '../../lib/i18n';

type TranslateFn = (key: string, vars?: Record<string, string | number>) => string;

const getStepNames = (t: TranslateFn): Record<OnboardingStep, string> => ({
  welcome: t('onboarding.frame.welcome'),
  about: t('onboarding.frame.about'),
  email: t('onboarding.frame.email'),
  brain: t('onboarding.frame.brain'),
  privacy: t('onboarding.frame.privacy'),
  join: t('onboarding.frame.join'),
});

export function OnboardingFrame({
  step,
  steps = onboardingSteps,
  onFeedback,
  mainRef,
  footer,
  children,
}: {
  step: OnboardingStep;
  steps?: readonly OnboardingStep[];
  onFeedback?(): void;
  mainRef?: Ref<HTMLElement>;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const t = useT();
  const welcome = step === 'welcome';
  const progressSteps = steps.filter((item) => item !== 'welcome');
  const index = progressSteps.findIndex((item) => item === step);
  return (
    <div className="ob" data-step={step}>
      {!welcome && (
        <header className="ob-header">
          <div className="ob-brand">
            <NoraLogo mode="still" />
            <span>Nora</span>
          </div>
          <div
            className="ob-dots"
            role="img"
            aria-label={t('onboarding.frame.stepOf', {
              n: index + 1,
              total: progressSteps.length,
            })}
          >
            {progressSteps.map((dot, at) => (
              <span
                key={dot}
                data-state={at < index ? 'done' : at === index ? 'current' : 'next'}
              />
            ))}
          </div>
          <div className="ob-header-end">
            {onFeedback && (
              <Button
                id="feedback-launcher"
                variant="ghost"
                size="sm"
                className="ob-feedback"
                onClick={onFeedback}
                aria-label={t('onboarding.frame.reportBug')}
              >
                <Bug size={16} aria-hidden="true" />
                <span className="ob-header-label">{t('onboarding.frame.reportBug')}</span>
              </Button>
            )}
          </div>
        </header>
      )}
      <main className="ob-main" ref={mainRef} tabIndex={-1} aria-label={getStepNames(t)[step]}>
        {children}
      </main>
      {footer && <footer className="ob-frame-footer">{footer}</footer>}
    </div>
  );
}
