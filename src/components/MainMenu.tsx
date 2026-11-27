import { Compass, Coins, Play, ShoppingBag, Star, Users, Volume2, VolumeX } from 'lucide-react';
import { CHARACTER_MAP } from '../data/characters';
import { SaveData } from '../types/game';

interface MainMenuProps {
  save: SaveData;
  muted: boolean;
  onToggleMute: () => void;
  onStartPlay: () => void;
  onOpenWorlds: () => void;
  onOpenCharacters: () => void;
  onOpenShop: () => void;
  onOpenSplash: () => void;
}

export function MainMenu({
  save,
  muted,
  onToggleMute,
  onStartPlay,
  onOpenWorlds,
  onOpenCharacters,
  onOpenShop,
  onOpenSplash,
}: MainMenuProps) {
  const totalStars = Object.values(save.worlds).reduce((acc, w) => acc + w.bestStars, 0);
  const charName = CHARACTER_MAP[save.activeCharacterId]?.name ?? 'Lira';

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4 sm:p-6 md:p-8">
      {/* Top Bar */}
      <header className="pointer-events-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenSplash}
            className="rounded-2xl border border-white/40 bg-white/90 px-4 py-2.5 shadow-lg transition-transform hover:scale-105 active:scale-95"
            title="Voltar à Tela Inicial"
          >
            <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl whitespace-nowrap">
              Aventuras de Lira
            </h1>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-4 rounded-2xl border border-white/40 bg-white/90 px-4 py-2 shadow-lg">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-amber-700 font-mono-num">
              <Coins className="h-4 w-4 text-amber-500" />
              <span>{save.totalCoins}</span>
            </div>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <div className="flex items-center gap-1.5 text-sm font-semibold text-indigo-700 font-mono-num">
              <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
              <span>{totalStars}/15</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Ativar som' : 'Silenciar som'}
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/40 bg-white/90 text-slate-800 shadow-lg transition-transform hover:scale-105 active:scale-95"
          >
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Bottom Action Dock keeping center 3D character completely unobstructed */}
      <div className="pointer-events-auto mx-auto flex w-full max-w-3xl flex-col items-center gap-3">
        <p className="rounded-xl bg-slate-900/75 px-3.5 py-1.5 text-xs font-medium text-white shadow">
          Arraste para girar {charName} · Cinco mundos mágicos para explorar
        </p>

        <div className="flex w-full flex-wrap items-center justify-center gap-2.5 rounded-3xl border border-white/45 bg-white/92 p-3 shadow-2xl">
          <button
            type="button"
            onClick={onStartPlay}
            className="flex min-h-12 flex-1 items-center justify-center gap-2.5 rounded-2xl bg-rose-500 px-6 py-3 font-display text-base font-bold text-white shadow-md transition-all hover:bg-rose-600 active:scale-95 whitespace-nowrap shrink-0"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>Jogar Agora</span>
          </button>

          <button
            type="button"
            onClick={onOpenWorlds}
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-sky-500 px-5 py-3 font-display text-base font-semibold text-white shadow-md transition-all hover:bg-sky-600 active:scale-95 whitespace-nowrap shrink-0"
          >
            <Compass className="h-5 w-5" />
            <span>Mundos</span>
          </button>

          <button
            type="button"
            onClick={onOpenCharacters}
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-violet-500 px-5 py-3 font-display text-base font-semibold text-white shadow-md transition-all hover:bg-violet-600 active:scale-95 whitespace-nowrap shrink-0"
          >
            <Users className="h-5 w-5" />
            <span>Personagens</span>
          </button>

          <button
            type="button"
            onClick={onOpenShop}
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-amber-500 px-5 py-3 font-display text-base font-semibold text-slate-950 shadow-md transition-all hover:bg-amber-400 active:scale-95 whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="h-5 w-5" />
            <span>Loja e Roupas</span>
          </button>
        </div>
      </div>
    </div>
  );
}
