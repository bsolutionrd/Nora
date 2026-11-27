import { SearchPicker } from './search-picker';
import { useT } from '../lib/i18n';

type TranslateFn = (key: string, vars?: Record<string, string | number>) => string;
const getTimeZoneLabels = (t: TranslateFn) => ({
  choose: t('timeZone.choose'),
  search: t('timeZone.search'),
  placeholder: t('timeZone.searchPlaceholder'),
  clear: t('timeZone.clearSearch'),
  list: t('timeZone.list'),
  empty: t('timeZone.empty'),
});

export function TimeZonePicker({
  zones,
  ...props
}: {
  value: string;
  zones: string[];
  disabled?: boolean;
  labelledBy: string;
  onChange(value: string): void;
}) {
  const t = useT();
  return (
    <SearchPicker
      {...props}
      options={zones.map((zone) => ({ value: zone, label: zone.replaceAll('_', ' ') }))}
      labels={getTimeZoneLabels(t)}
    />
  );
}
