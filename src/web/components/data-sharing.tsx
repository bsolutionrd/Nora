import type { ReactNode } from 'react';
import {
  ArrowUpRight,
  ChartColumn,
  Globe2,
  LockKeyhole,
  MessageSquareText,
  type IconComponent,
} from './icons';
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from './ui';
import { useT } from '../lib/i18n';

const detailsUrl = 'https://nod.n8n.io/docs/trust/privacy/';

function Item({
  icon: Icon,
  title,
  state,
  children,
}: {
  icon: IconComponent;
  title: string;
  state?: string;
  children: ReactNode;
}) {
  return (
    <li>
      <Icon size={20} aria-hidden="true" />
      <div>
        <p className="data-sharing-title">
          <strong>{title}</strong>
          {state && <span>{state}</span>}
        </p>
        <p>{children}</p>
      </div>
    </li>
  );
}

const state = (on: boolean) => (on ? 'On' : 'Off');

export function DataSharing({
  usage,
  traces,
  className,
}: {
  usage?: boolean;
  traces?: boolean;
  className?: string;
}) {
  const t = useT();
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className={className}>
          {t('dataSharing.title')}
        </button>
      </DialogTrigger>
      <DialogContent className="data-sharing">
        <DialogTitle>{t('dataSharing.title')}</DialogTitle>
        <DialogDescription>{t('dataSharing.intro')}</DialogDescription>
        <ul>
          {usage !== undefined && (
            <Item icon={ChartColumn} title={t('dataSharing.usageTitle')} state={state(usage)}>
              {t('dataSharing.usageBody')}
            </Item>
          )}
          {traces !== undefined && (
            <Item
              icon={MessageSquareText}
              title={t('dataSharing.tracesTitle')}
              state={state(traces)}
            >
              {t('dataSharing.tracesBody')}
            </Item>
          )}
          <Item icon={Globe2} title={t('dataSharing.modelsTitle')}>
            {t('dataSharing.modelsBody')}
          </Item>
          <Item icon={LockKeyhole} title={t('dataSharing.vaultTitle')}>
            {t('dataSharing.vaultBody')}
          </Item>
        </ul>
        <p>{t('dataSharing.composioNote')}</p>
        <p>{t('dataSharing.euNote')}</p>
        <p>{t('dataSharing.signupNote')}</p>
        <p>{t('dataSharing.offNote')}</p>
        <div className="data-sharing-actions">
          <a href={detailsUrl} target="_blank" rel="noreferrer">
            {t('dataSharing.fullDetails')}
            <ArrowUpRight size={14} aria-hidden="true" />
          </a>
          <DialogClose asChild>
            <Button>{t('dataSharing.gotIt')}</Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
