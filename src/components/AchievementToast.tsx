import { Sparkles, Trophy, X } from 'lucide-react';
import { getThemeConfig } from '../lib/themes';
import type { AchievementItem, MotivationThemeId } from '../types/motivation';

interface AchievementToastProps {
  achievement: AchievementItem;
  themeId: MotivationThemeId;
  onDismiss: () => void;
}

export function AchievementToast({ achievement, themeId, onDismiss }: AchievementToastProps) {
  const cfg = getThemeConfig(themeId);

  return (
    <div
      className={`fixed bottom-5 right-5 z-50 w-[calc(100%-2.5rem)] max-w-md animate-bounce-once rounded-3xl border-2 p-5 text-white shadow-2xl ${cfg.toastBorderClass} ${cfg.toastBgClass}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/10 ${cfg.toastAccentText}`}>
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <p className={`flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-widest ${cfg.toastAccentText}`}>
              <Sparkles className="h-3.5 w-3.5" />
              {cfg.achievementPopupLabel}
            </p>
            <h3 className="text-base font-bold leading-tight text-white">{achievement.title}</h3>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="Schließen"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-slate-200">{achievement.announcement}</p>

      <div className={`mt-3 rounded-xl border px-3 py-2 text-xs ${cfg.toastRewardBox}`}>
        <span className="font-bold">{cfg.rewardLabel}:</span> {achievement.reward}
      </div>
    </div>
  );
}
