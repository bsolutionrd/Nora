import { Tooltip } from './tooltip';
import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Flag, Gamepad2, Heart, Leaf, Lightbulb, Plane, Plus, Smile, Utensils } from './icons';
import { reactionEmoji } from '../../shared/emoji';
import { reactionName } from '../lib/reactions';
import { Loading } from './ui';
import { currentTheme, subscribeTheme } from '../lib/theme';
import { useT } from '../lib/i18n';

const commonReactions = ['👍', '❤️', '😂', '🎉', '😮', '🙏'];

const EmojiCatalog = lazy(async () => {
  const { default: Picker, Categories, EmojiStyle, Theme } = await import('emoji-picker-react');
  const EmojiPicker = (Picker as typeof Picker & { default?: typeof Picker }).default ?? Picker;
  const categoryIcons = {
    [Categories.SMILEYS_PEOPLE]: <Smile size={18} aria-hidden="true" />,
    [Categories.ANIMALS_NATURE]: <Leaf size={18} aria-hidden="true" />,
    [Categories.FOOD_DRINK]: <Utensils size={18} aria-hidden="true" />,
    [Categories.TRAVEL_PLACES]: <Plane size={18} aria-hidden="true" />,
    [Categories.ACTIVITIES]: <Gamepad2 size={18} aria-hidden="true" />,
    [Categories.OBJECTS]: <Lightbulb size={18} aria-hidden="true" />,
    [Categories.SYMBOLS]: <Heart size={18} aria-hidden="true" />,
    [Categories.FLAGS]: <Flag size={18} aria-hidden="true" />,
  };
  return {
    default: function Catalog({ onSelect }: { onSelect(emoji: string, name: string): void }) {
  const t = useT();
      const theme = useSyncExternalStore(subscribeTheme, currentTheme, () => 'light');
      return (
        <EmojiPicker
          emojiStyle={EmojiStyle.NATIVE}
          theme={theme === 'dark' ? Theme.DARK : Theme.LIGHT}
          width="100%"
          height="100%"
          categoryIcons={categoryIcons}
          autoFocusSearch
          searchPlaceholder={t('emoji.search')}
          previewConfig={{ showPreview: false }}
          categories={[
            { category: Categories.SMILEYS_PEOPLE, name: t('emoji.smileys') },
            { category: Categories.ANIMALS_NATURE, name: t('emoji.animals') },
            { category: Categories.FOOD_DRINK, name: t('emoji.food') },
            { category: Categories.TRAVEL_PLACES, name: t('emoji.travel') },
            { category: Categories.ACTIVITIES, name: t('emoji.activities') },
            { category: Categories.OBJECTS, name: t('emoji.objects') },
            { category: Categories.SYMBOLS, name: t('emoji.symbols') },
            { category: Categories.FLAGS, name: t('emoji.flags') },
          ]}
          onEmojiClick={(selection) => {
            if (!selection.isCustom)
              onSelect(selection.emoji, selection.names.at(-1) ?? selection.emoji);
          }}
        />
      );
    },
  };
});

export default function ReactionPicker({
  expanded,
  selected,
  onExpand,
  onSelect,
}: {
  expanded: boolean;
  selected: string | null;
  onExpand(): void;
  onSelect(emoji: string, name: string): void;
}) {
  const t = useT();
  const strip = useRef<HTMLDivElement>(null);
  const initial = Math.max(0, commonReactions.indexOf(reactionEmoji(selected ?? '')));
  const [active, setActive] = useState(initial);
  useEffect(() => {
    if (!expanded)
      strip.current
        ?.querySelector<HTMLButtonElement>('[tabindex="0"]')
        ?.focus({ preventScroll: true });
  }, [expanded]);
  if (expanded)
    return (
      <Suspense fallback={<Loading label={t('emoji.loading')} />}>
        <EmojiCatalog onSelect={onSelect} />
      </Suspense>
    );
  return (
    <div
      className="chat-reaction-strip"
      role="toolbar"
      aria-label={t('emoji.quickReactions')}
      ref={strip}
      onKeyDown={(event) => {
        if (
          !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key) ||
          event.defaultPrevented ||
          event.nativeEvent.isComposing ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey
        )
          return;
        event.preventDefault();
        const buttons = Array.from(event.currentTarget.querySelectorAll('button'));
        const next =
          event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? buttons.length - 1
              : (active + (event.key === 'ArrowLeft' ? -1 : 1) + buttons.length) % buttons.length;
        setActive(next);
        buttons[next]?.focus({ preventScroll: true });
      }}
    >
      {commonReactions.map((emoji, index) => (
        <Tooltip key={emoji} content={reactionName(emoji)}>
          <button
            type="button"
            aria-label={reactionName(emoji)}
            aria-pressed={reactionEmoji(selected ?? '') === emoji}
            tabIndex={active === index ? 0 : -1}
            onFocus={() => setActive(index)}
            onClick={() => onSelect(emoji, reactionName(emoji))}
          >
            <span aria-hidden="true">{emoji}</span>
          </button>
        </Tooltip>
      ))}
      <Tooltip content={t('emoji.more')}>
        <button
          type="button"
          className="chat-reaction-more"
          aria-label={t('emoji.more')}
          tabIndex={active === commonReactions.length ? 0 : -1}
          onFocus={() => setActive(commonReactions.length)}
          onClick={onExpand}
        >
          <Plus size={19} aria-hidden="true" />
        </button>
      </Tooltip>
    </div>
  );
}
