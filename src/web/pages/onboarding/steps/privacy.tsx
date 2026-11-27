import { useState } from 'react';
import { DataSharing } from '../../../components/data-sharing';
import { Rise } from '../../../components/motion';
import { Button } from '../../../components/ui';
import { errorMessage } from '../../../lib/api';
import { useT } from '../../../lib/i18n';
import type { StepProps } from '..';
import { Bubble, Footer, Messages, useReveal, type RevealStep } from '../motion';

export function Privacy({ arrived, onNext, onBack, nextLabel, traces, usageShared }: StepProps) {
  const t = useT();
  const items = [
    ...(traces
      ? [
          <Bubble>{t('onboarding.privacy.helpImprove')}</Bubble>,
          <Bubble>{t('onboarding.privacy.tracesDetail')}</Bubble>,
        ]
      : []),
    ...(usageShared
      ? [
          <Bubble>
            {t(
              traces
                ? 'onboarding.privacy.usageDetailAlso'
                : 'onboarding.privacy.usageDetail',
            )}
          </Bubble>,
        ]
      : []),
  ];
  const sequence: RevealStep[] = [
    { typing: 450 },
    ...items.slice(1).map(() => ({ wait: 200 })),
    { wait: 200 },
  ];
  const { revealed, typing, done, skip } = useReveal(sequence, {
    enabled: arrived === 'forward',
  });
  const [saving, setSaving] = useState<boolean | null>(null);
  const [error, setError] = useState('');
  async function choose(value: boolean) {
    if (!traces || saving !== null) return;
    setSaving(value);
    setError('');
    try {
      await traces.onChange(value);
      onNext();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setSaving(null);
    }
  }
  return (
    <section className="ob-step ob-privacy" onClick={done ? undefined : skip}>
      <Messages revealed={revealed} typing={typing} items={items} />
      <Rise show={done} className="ob-choices">
        <DataSharing
          className="ob-link ob-data-sharing"
          usage={Boolean(usageShared)}
          traces={traces?.enabled}
        />
        {traces ? (
          <>
            <Button
              variant="secondary"
              disabled={saving !== null}
              aria-busy={saving === false}
              onClick={() => void choose(false)}
            >
              {t('onboarding.notNow')}
            </Button>
            <Button
              disabled={saving !== null}
              aria-busy={saving === true}
              onClick={() => void choose(true)}
            >
              {t('onboarding.privacy.shareTraces')}
            </Button>
          </>
        ) : (
          <Button onClick={onNext}>{nextLabel ?? t('common.continue')}</Button>
        )}
        {error && (
          <p className="ob-choices-error" role="alert" data-analytics-private>
            {error}
          </p>
        )}
      </Rise>
      <Footer onBack={onBack} busy={saving !== null} />
    </section>
  );
}
