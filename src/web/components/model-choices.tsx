import { Fragment } from 'react';
import type { Schedule, Task } from '../../shared/contracts';
import {
  canReuseWorkCost,
  repriceUsd,
  routeModel,
  type ModelLane,
  type ModelSelection,
  type ModelsResponse,
  type WorkKind,
  type WorkUsage,
  type WorkUsageResponse,
} from '../../shared/models';
import { useModels } from '../hooks/use-models';
import { usePageData } from '../hooks/use-page-data';
import { api, errorMessage } from '../lib/api';
import { money } from '../lib/money';
import { pageDataCache } from '../lib/page-data-cache';
import { schedulesPath } from '../lib/schedule-reconciliation';
import { ModelPicker, type ModelTarget } from './models';
import { useT } from '../lib/i18n';

const workUsagePath = '/api/usage/work';

type TranslateFn = (key: string, vars?: Record<string, string | number>) => string;

function splitOn(
  t: TranslateFn,
  key: string,
  vars: Record<string, string | number>,
  marker: string,
): [string, string] {
  const [before = '', after = ''] = t(key, { ...vars, [marker]: '\u0000' }).split('\u0000');
  return [before, after];
}

function getKindName(t: TranslateFn, kind: WorkKind): string {
  return kind === 'chat'
    ? t('models.kind.chat')
    : kind === 'schedule'
      ? t('models.kind.schedules')
      : t('models.kind.background');
}

function modelOf(data: ModelsResponse, choice: ModelSelection | null | undefined) {
  return data.connections
    .find((item) => item.id === choice?.connectionId)
    ?.models.find((item) => item.id === choice?.modelId);
}

function kept(data: ModelsResponse, choice: ModelSelection | null | undefined) {
  return choice && data.connections.some((item) => item.id === choice.connectionId) ? choice : null;
}

function same(a: ModelSelection | null | undefined, b: ModelSelection | null | undefined) {
  return (
    a?.connectionId === b?.connectionId && a?.modelId === b?.modelId && a?.effort === b?.effort
  );
}

async function saved<T>(path: string, body: unknown, update: (value: T) => void) {
  try {
    update(await api<T>(path, { method: 'PUT', body: JSON.stringify(body) }));
    void pageDataCache.refresh(workUsagePath, true);
    return true as const;
  } catch (cause) {
    return errorMessage(cause);
  }
}

function laneTarget(
  t: TranslateFn,
  data: ModelsResponse,
  lane: ModelLane,
  usage: WorkUsage | undefined,
): ModelTarget {
  const value = data.routes?.[lane] ?? null;
  return {
    title: lane === 'schedule' ? t('models.target.schedules') : t('models.target.background'),
    value: value === 'light' ? value : kept(data, value),
    defaults: [
      { value: null, label: t('models.sameModel'), model: data.selection },
      ...(data.light
        ? [{ value: 'light' as const, label: t('models.lightModel'), model: data.light }]
        : []),
    ],
    usage,
    save: (route) =>
      saved<ModelsResponse>('/api/models/routes', { lane, route }, (result) =>
        pageDataCache.update('/api/models', () => result),
      ),
  };
}

function backupTarget(t: TranslateFn, data: ModelsResponse, index: number): ModelTarget {
  const list = data.backups ?? [];
  return {
    title:
      index < list.length
        ? t('models.backupModelN', { n: index + 1 })
        : t('models.addBackup'),
    value: list[index] ?? null,
    defaults: index < list.length ? [{ value: null, label: t('models.noBackup'), model: null }] : [],
    save: (choice) => {
      const next = [...list];
      if (choice && choice !== 'light') next[index] = choice;
      else next.splice(index, 1);
      return saved<ModelsResponse>('/api/models/backups', { backups: next }, (result) =>
        pageDataCache.update('/api/models', () => result),
      );
    },
  };
}

function scheduleTarget(
  t: TranslateFn,
  data: ModelsResponse,
  schedule: Schedule,
  usage: WorkUsage | undefined,
): ModelTarget {
  return {
    title: t('models.modelForTitle', { title: schedule.title }),
    value: kept(data, schedule.model),
    defaults: [
      {
        value: null,
        label: t('models.sameAsSchedules'),
        model: routeModel(data, 'schedule')?.selection ?? null,
      },
    ],
    usage,
    save: (model) =>
      saved<Schedule>(
        `${schedulesPath}/${encodeURIComponent(schedule.id)}/model`,
        { model },
        (result) =>
          pageDataCache.update<Schedule[]>(
            schedulesPath,
            (items) => items?.map((item) => (item.id === result.id ? result : item)) ?? items,
          ),
      ),
  };
}

function taskTarget(
  t: TranslateFn,
  data: ModelsResponse,
  task: Task & { work: WorkKind },
  usage: WorkUsage | undefined,
): ModelTarget {
  return {
    title: t('models.modelForTitle', { title: task.title }),
    value: kept(data, task.model),
    defaults: [
      {
        value: null,
        label: task.scheduleModel
          ? t('models.sameAsSchedule')
          : t('models.sameAsKind', { kind: getKindName(t, task.work) }),
        model: routeModel(data, task.work, { schedule: task.scheduleModel })?.selection ?? null,
      },
    ],
    usage,
    save: (model) =>
      saved<Task>(`/api/tasks/${encodeURIComponent(task.id)}/model`, { model }, (result) =>
        pageDataCache.update<Task[]>(
          '/api/tasks',
          (items) => items?.map((item) => (item.id === result.id ? result : item)) ?? items,
        ),
      ),
  };
}

function estimate(
  t: TranslateFn,
  data: ModelsResponse,
  parts: Array<{ usage: WorkUsage | undefined; model: ModelSelection | null | undefined }>,
) {
  let recorded = 0;
  let projected = 0;
  const unpriced = new Set<string>();
  for (const { usage, model } of parts) {
    const spent = usage ? usage.agentUsd + usage.otherUsd : 0;
    if (!usage || spent <= 0) continue;
    recorded += spent;
    const choice = modelOf(data, model);
    if (choice && canReuseWorkCost(usage, choice.id, choice.pricing)) {
      projected += spent;
      continue;
    }
    const value = choice && repriceUsd(usage, choice.pricing, choice.audio);
    if (value === null || value === undefined) unpriced.add(choice?.name ?? t('models.unavailableModel'));
    else projected += value;
  }
  return { recorded, projected, unpriced: [...unpriced] };
}

export function ModelSentences() {
  const t = useT();
  const models = useModels();
  const usage = usePageData<WorkUsageResponse>(workUsagePath);
  const schedules = usePageData<Schedule[]>(schedulesPath);
  const tasks = usePageData<Task[]>('/api/tasks');
  const data = models.data;
  if (!data) return null;
  const chat = modelOf(data, data.selection);
  const backups = data.backups ?? [];
  const lane = (kind: ModelLane) => {
    const value = data.routes?.[kind];
    const light = value === 'light' && data.light && modelOf(data, data.light);
    const own = value === 'light' ? null : kept(data, value);
    return (
      <>
        <ModelPicker
          appearance="statement"
          manageConnections={false}
          target={laneTarget(t, data, kind, usage.data?.lanes[kind])}
          label={
            light
              ? t('models.lightModelLower')
              : own
                ? (modelOf(data, own)?.name ?? t('models.unavailableModel'))
                : t('models.sameModelLower')
          }
        />
        {light ? `, ${light.name}` : ''}
      </>
    );
  };
  const ownSchedules = (schedules.data ?? []).filter(
    (schedule) =>
      kept(data, schedule.model) &&
      !same(
        routeModel(data, 'schedule', { schedule: schedule.model })?.selection,
        routeModel(data, 'schedule')?.selection,
      ),
  );
  const ownTasks = (tasks.data ?? []).filter(
    (task): task is Task & { work: WorkKind } =>
      Boolean(task.work && kept(data, task.model)) &&
      !task.closedAt &&
      !same(task.model, routeModel(data, task.work!, { schedule: task.scheduleModel })?.selection),
  );
  const work = usage.data;
  const price =
    work &&
    estimate(t, data, [
      { usage: work.lanes.chat, model: data.selection },
      { usage: work.lanes.schedule, model: routeModel(data, 'schedule')?.selection },
      { usage: work.lanes.background, model: routeModel(data, 'background')?.selection },
      ...(work.own ?? []).map(({ kind, task, schedule, ...usage }) => ({
        usage,
        model: routeModel(data, kind, { task, schedule })?.selection,
      })),
    ]);
  const [chatBefore, chatAfter] = splitOn(t, 'models.chatSentence', {}, 'model');
  const [backupBefore, backupAfter] = splitOn(t, 'models.backupSentence', {}, 'backups');
  const [schedulesBefore, schedulesAfter] = splitOn(t, 'models.schedulesSentence', {}, 'lane');
  const [backgroundBefore, backgroundAfter] = splitOn(t, 'models.backgroundSentence', {}, 'lane');
  return (
    <section className="model-current-section" aria-label={t('models.yourModels')}>
      <div className="statement-summary model-sentences">
        <p>
          {chatBefore}
          <ModelPicker
            appearance="statement"
            manageConnections={false}
            usage={work?.lanes.chat}
            label={chat?.name ?? t('models.noModelYet')}
          />
          {chatAfter}
        </p>
        {chat && (
          <p>
            {backupBefore}
            {backups.length
              ? backups.map((choice, index) => (
                  <Fragment key={index}>
                    {index ? `${t('models.thenFragment')} ` : ''}
                    <ModelPicker
                      appearance="statement"
                      manageConnections={false}
                      target={backupTarget(t, data, index)}
                      label={`${modelOf(data, choice)?.name ?? t('models.unavailableModel')}${
                        choice.connectionId === data.selection?.connectionId &&
                        choice.modelId === data.selection?.modelId
                          ? ` ${t('models.alreadyChat')}`
                          : ''
                      }`}
                    />
                  </Fragment>
                ))
              : t('models.noOtherModel')}
            {backupAfter}
          </p>
        )}
        <p>
          {schedulesBefore}
          {lane('schedule')}
          {schedulesAfter}
        </p>
        <p>
          {backgroundBefore}
          {lane('background')}
          {backgroundAfter}
        </p>
        {ownSchedules.map((schedule) => {
          const [before, after] = splitOn(
            t,
            'models.usesSentence',
            { title: schedule.title },
            'model',
          );
          return (
            <p key={schedule.id}>
              {before}
              <ModelPicker
                appearance="statement"
                manageConnections={false}
                target={scheduleTarget(t, data, schedule, work?.schedules[schedule.id])}
                label={modelOf(data, schedule.model)?.name ?? t('models.unavailableModel')}
              />
              {after}
            </p>
          );
        })}
        {ownTasks.map((task) => {
          const [before, after] = splitOn(
            t,
            'models.usesSentence',
            { title: task.title },
            'model',
          );
          return (
            <p key={task.id}>
              {before}
              <ModelPicker
                appearance="statement"
                manageConnections={false}
                target={taskTarget(t, data, task, work?.tasks[task.id])}
                label={modelOf(data, task.model)?.name ?? t('models.unavailableModel')}
              />
              {after}
            </p>
          );
        })}
      </div>
      {chat && backups.length < 3 && (
        <p className="model-sentences-note">
          <ModelPicker
            appearance="statement"
            manageConnections={false}
            target={backupTarget(t, data, backups.length)}
            label={t('models.addBackup')}
          />
        </p>
      )}
      {chat?.audio && (
        <p className="model-sentences-note">
          {chat.textModelName
            ? t('models.textSupport', { name: chat.textModelName })
            : t('models.textModelUnavailable')}
        </p>
      )}
      {price && price.recorded > 0 && (
        <p className="model-sentences-note" role="status">
          {price.unpriced.length
            ? t('models.noPriceWork', {
                names: price.unpriced.join(` ${t('models.andFragment').trim()} `),
              })
            : Math.abs(price.projected - price.recorded) >= 0.01
              ? t('models.projectedSentence', {
                  projected: money(price.projected),
                  recorded: money(price.recorded),
                })
              : t('models.last30', { recorded: money(price.recorded) })}
        </p>
      )}
    </section>
  );
}

export function WorkModel({ task }: { task: Task }) {
  const t = useT();
  const models = useModels();
  const usage = usePageData<WorkUsageResponse>(workUsagePath);
  const data = models.data;
  const kind = task.work;
  if (!data || !kind) return null;
  const current = routeModel(data, kind, { task: task.model, schedule: task.scheduleModel });
  if (!current) return null;
  const chosen = modelOf(data, current.selection);
  const follows =
    current.follows === 'task'
      ? t('models.ownChoice')
      : current.follows === 'schedule'
        ? t('models.sameAsScheduleLower')
        : current.follows === 'light'
          ? `${t('models.sameAsKind', { kind: getKindName(t, kind) })}, ${t('models.lightModelLower')}`
          : t('models.sameAsKind', { kind: getKindName(t, kind) });
  return (
    <div className="work-model">
      <span className="work-model-label">{t('models.modelLabel')}</span>
      <span className="work-model-value">
        <strong>{chosen?.name ?? t('models.modelUnavailable')}</strong> · {follows}
      </span>
      <ModelPicker
        manageConnections={false}
        target={taskTarget(t, data, { ...task, work: kind }, usage.data?.tasks[task.id])}
        label={t('models.change')}
        appearance="quiet"
      />
    </div>
  );
}

export function ScheduleCost({ schedule }: { schedule: Schedule }) {
  const t = useT();
  const models = useModels();
  const usage = usePageData<WorkUsageResponse>(workUsagePath);
  const data = models.data;
  const current = data && routeModel(data, 'schedule', { schedule: schedule.model });
  const name = data && current ? modelOf(data, current.selection)?.name : undefined;
  const spent = usage.data?.schedules[schedule.id];
  const recent = spent ? spent.agentUsd + spent.otherUsd : 0;
  const [moneyBefore, moneyAfter] = splitOn(t, 'models.moneyLast30', { money: money(recent) }, 'money');
  if (schedule.kind !== 'recurring' && recent <= 0) return null;
  return (
    <div className="work-model">
      <span className="work-model-label">{t('models.expectedCost')}</span>
      <span className="work-model-value">
        {schedule.monthlyUsd !== null ? (
          <>
            <strong>{t('models.perMonth', { money: money(schedule.monthlyUsd) })}</strong>
            {name && ` ${t('models.onModel', { name })}`}
            {recent > 0 && ` · ${t('models.moneyLast30', { money: money(recent) })}`}
          </>
        ) : schedule.kind === 'recurring' ? (
          <>
            <strong>{t('models.noEstimate')}</strong>
            {recent > 0 && ` · ${t('models.moneyLast30', { money: money(recent) })}`}
          </>
        ) : (
          <>
            {moneyBefore}
            <strong>{money(recent)}</strong>
            {moneyAfter}
          </>
        )}
      </span>
    </div>
  );
}

export function ScheduleModel({ schedule }: { schedule: Schedule }) {
  const t = useT();
  const models = useModels();
  const usage = usePageData<WorkUsageResponse>(workUsagePath);
  const data = models.data;
  if (!data) return null;
  const current = routeModel(data, 'schedule', { schedule: schedule.model });
  if (!data.connections.some((item) => item.status === 'connected')) return null;
  return (
    <ModelPicker
      manageConnections={false}
      target={scheduleTarget(t, data, schedule, usage.data?.schedules[schedule.id])}
      label={current && !modelOf(data, current.selection) ? t('models.modelUnavailable') : undefined}
    />
  );
}
