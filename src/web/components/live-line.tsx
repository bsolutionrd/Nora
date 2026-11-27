import { useEffect, useId, useRef, useState } from 'react';
import Markdown from 'react-markdown';
import type { Activity } from '../../shared/contracts';
import { Check, ChevronDown } from './icons';
import { useT } from '../lib/i18n';

const quietMinutes = (since: string) => Math.floor((Date.now() - Date.parse(since)) / 60_000);

const idleWordKeys = [
  'liveLine.noddingAlong',
  'liveLine.noddingThoughtfully',
  'liveLine.connectingNodes',
  'liveLine.wiringUp',
  'liveLine.untangling',
  'liveLine.pluggingIn',
  'liveLine.workflowing',
  'liveLine.tracingFlow',
  'liveLine.followingThread',
  'liveLine.joiningDots',
  'liveLine.liningDominoes',
  'liveLine.liningUp',
  'liveLine.sketchingPlan',
  'liveLine.doodling',
  'liveLine.mappingOut',
  'liveLine.pickingPath',
  'liveLine.rummaging',
  'liveLine.sortingPile',
  'liveLine.shufflingDeck',
  'liveLine.squinting',
  'liveLine.readingBetween',
  'liveLine.turningOver',
  'liveLine.weighingUp',
  'liveLine.chasingHunch',
  'liveLine.puttingTogether',
  'liveLine.countingFingers',
  'liveLine.rollingSleeves',
  'liveLine.underHood',
  'liveLine.dustingToolbox',
  'liveLine.warmingGears',
  'liveLine.oilingCogs',
  'liveLine.flippingSwitches',
  'liveLine.tuningIn',
  'liveLine.humming',
  'liveLine.untyingKnots',
  'liveLine.nudgingPieces',
  'liveLine.polishingPlan',
  'liveLine.gatheringThreads',
  'liveLine.rightDrawer',
  'liveLine.fittingPuzzle',
];

function useQuietMinutes(since: string, enabled: boolean) {
  const [minutes, setMinutes] = useState(() => quietMinutes(since));
  useEffect(() => {
    setMinutes(quietMinutes(since));
    if (!enabled) return;
    const timer = setInterval(() => setMinutes(quietMinutes(since)), 15_000);
    return () => clearInterval(timer);
  }, [since, enabled]);
  return enabled && minutes > 0 ? minutes : 0;
}

function useIdleWord(enabled: boolean) {
  const [order] = useState(() => {
    const words = [...idleWordKeys];
    for (let index = words.length - 1; index > 0; index--) {
      const pick = Math.floor(Math.random() * (index + 1));
      [words[index], words[pick]] = [words[pick]!, words[index]!];
    }
    return words;
  });
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const timer = setInterval(() => setIndex((current) => (current + 1) % order.length), 2500);
    return () => clearInterval(timer);
  }, [enabled, order]);
  return order[index]!;
}

export function LiveLine({
  item,
  quiet = true,
  history = true,
  clipped = false,
}: {
  item?: Activity;
  quiet?: boolean;
  history?: boolean;
  clipped?: boolean;
}) {
  const t = useT();
  const labelId = useId();
  const label = useRef<HTMLSpanElement>(null);
  const step = item?.step?.trim();
  const site = item?.doing === 'tool' ? item.site : null;
  const minutes = useQuietMinutes(item?.quietSince ?? '', quiet && Boolean(item));
  const work =
    item?.doing === 'tool'
      ? item.tool
      : item?.doing === 'model' && minutes && item.model
        ? t('liveLine.waitingModel', { model: item.model })
        : undefined;
  const described = step || (site && t('liveLine.usingSite', { site })) || work;
  const queued = item?.doing === 'queued';
  const word = useIdleWord(!described && !queued);
  const meta = [step ? site || work : null, minutes ? `${minutes} min` : null]
    .filter(Boolean)
    .join(' · ');
  useEffect(() => {
    if (label.current) label.current.title = described ? (label.current.textContent ?? '') : '';
  }, [described, meta]);
  const current = (
    <span className="live-line-current" id={labelId} role="status" ref={label}>
      {described ? (
        <Markdown allowedElements={[]} unwrapDisallowed>
          {described}
        </Markdown>
      ) : queued ? (
        t('liveLine.working')
      ) : (
        <>
          <span className="sr-only">{t('liveLine.working')}</span>
          <span aria-hidden="true">{t(word)}</span>
        </>
      )}
      {meta && ` · ${meta}`}
    </span>
  );
  const recent = item?.recent ?? [];
  if (!history || !item || !(recent.length || (clipped && described))) return current;
  return (
    <details className="live-line" key={item.turnId}>
      <summary aria-labelledby={labelId}>
        {current}
        <ChevronDown size={14} aria-hidden="true" />
      </summary>
      {recent.length > 0 && (
        <ol aria-label={t('liveLine.recentActivity')}>
          {recent.map((entry) => (
            <li key={entry.id}>
              <Check size={12} aria-hidden="true" />
              <span>
                <Markdown allowedElements={[]} unwrapDisallowed>
                  {entry.summary}
                </Markdown>
                {entry.site && <span className="live-line-site"> · {entry.site}</span>}
              </span>
            </li>
          ))}
        </ol>
      )}
    </details>
  );
}
