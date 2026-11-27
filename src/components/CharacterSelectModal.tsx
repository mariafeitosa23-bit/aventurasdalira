import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Users,
} from 'lucide-react';
import { CHARACTERS } from '../data/characters';
import { CharacterDef, SaveData } from '../types/game';
import { CharacterPortrait } from './CharacterPortrait';

interface CharacterSelectModalProps {
  save: SaveData;
  onSelectOrUnlock: (character: CharacterDef) => void;
  onOpenShop: () => void;
  onBack: () => void;
  onSetView: (view: 'front' | 'back') => void;
  onRotate: (delta: number) => void;
  onToggleAutoSpin: (auto: boolean) => void;
  onCelebrate: () => void;
}

export function CharacterSelectModal({
  save,
  onSelectOrUnlock,
  onOpenShop,
  onBack,
  onSetView,
  onRotate,
  onToggleAutoSpin,
  onCelebrate,
}: CharacterSelectModalProps) {
  const [autoSpin, setAutoSpin] = useState(false);

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4 lg:p-5">
      {/* Top Bar */}
      <div className="pointer-events-none flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="pointer-events-auto flex h-11 items-center gap-2.5 rounded-full border-2 border-pink-200 bg-gradient-to-b from-pink-400 to-rose-600 pl-2 pr-5 font-display text-base font-bold text-white shadow-lg transition-transform hover:scale-105 active:scale-95 whitespace-nowrap shrink-0"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-rose-600 shadow">
            <ArrowLeft className="h-4 w-4 stroke-[3]" />
          </span>
          <span>Voltar</span>
        </button>

        <div className="pointer-events-auto flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenShop}
            className="flex h-10 items-center gap-2 rounded-full border-2 border-amber-200 bg-gradient-to-b from-amber-400 to-orange-500 px-4 font-display text-sm font-bold text-slate-950 shadow-lg transition-transform hover:scale-105 active:scale-95 whitespace-nowrap"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Loja de Roupas</span>
          </button>

          <div className="flex h-10 items-center gap-2 rounded-full border-2 border-amber-300 bg-gradient-to-b from-purple-700 to-indigo-900 px-3.5 text-sm font-bold text-white shadow-lg">
            <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
              <circle cx="12" cy="12" r="10.5" fill="#f59e0b" stroke="#fde047" strokeWidth="1.5" />
              <circle cx="12" cy="12" r="7.5" fill="#fbbf24" />
            </svg>
            <span className="font-display text-base font-bold tabular-nums">
              {save.totalCoins}
            </span>
          </div>
        </div>
      </div>

      {/* Center-Left 3D Preview Controls + Right Character Grid */}
      <div className="pointer-events-none mt-2 flex min-h-0 flex-1 flex-col gap-3 md:flex-row md:items-stretch md:justify-between">
        {/* Bottom-Center / Left Pedestal Rotate Arrows */}
        <div className="pointer-events-none flex min-h-0 flex-1 flex-col justify-end md:items-center">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 pb-1 md:pb-3">
            <button
              type="button"
              onClick={() => onRotate(-0.7)}
              aria-label="Girar personagem para a esquerda"
              className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-pink-200 bg-gradient-to-b from-pink-400 to-rose-600 text-white shadow-lg transition-transform hover:scale-110 active:scale-95"
            >
              <ChevronLeft className="h-6 w-6 stroke-[3]" />
            </button>

            <div className="flex items-center gap-1 rounded-full border-2 border-purple-200 bg-purple-900/90 px-2 py-1 shadow-lg">
              <button
                type="button"
                onClick={() => {
                  setAutoSpin(false);
                  onSetView('front');
                }}
                className="rounded-full px-2.5 py-1 font-display text-xs font-bold text-white transition-colors hover:bg-pink-500 whitespace-nowrap"
              >
                Frente
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoSpin(false);
                  onSetView('back');
                }}
                className="rounded-full px-2.5 py-1 font-display text-xs font-bold text-white transition-colors hover:bg-pink-500 whitespace-nowrap"
              >
                Costas
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !autoSpin;
                  setAutoSpin(next);
                  onToggleAutoSpin(next);
                }}
                className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-display text-xs font-bold transition-colors whitespace-nowrap ${
                  autoSpin ? 'bg-pink-500 text-white' : 'text-purple-100 hover:bg-purple-700'
                }`}
              >
                <RefreshCw className="h-3 w-3" />
                <span>360°</span>
              </button>
              <button
                type="button"
                onClick={onCelebrate}
                className="flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 font-display text-xs font-bold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap"
              >
                <Sparkles className="h-3 w-3" />
                <span>Pose</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onRotate(0.7)}
              aria-label="Girar personagem para a direita"
              className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-pink-200 bg-gradient-to-b from-pink-400 to-rose-600 text-white shadow-lg transition-transform hover:scale-110 active:scale-95"
            >
              <ChevronRight className="h-6 w-6 stroke-[3]" />
            </button>
          </div>
        </div>

        {/* Right Character Picker Panel */}
        <aside className="pointer-events-auto relative mt-3 flex max-h-[54vh] w-full flex-col rounded-[28px] border-[3px] border-purple-200 bg-gradient-to-b from-violet-500 via-purple-600 to-indigo-700 p-2.5 pt-7 shadow-2xl md:mt-2 md:max-h-full md:w-[54%] md:max-w-[740px] md:p-3.5 md:pt-8">
          <div className="absolute -top-6 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border-[3px] border-amber-300 bg-gradient-to-b from-pink-400 via-rose-500 to-pink-600 px-7 py-1.5 shadow-xl">
            <Users className="h-5 w-5 text-amber-200" />
            <h1 className="px-1 font-display text-xl font-bold tracking-wide text-white drop-shadow sm:text-2xl whitespace-nowrap">
              Escolher Personagem
            </h1>
          </div>

          <div className="custom-scroll grid flex-1 grid-cols-1 gap-2.5 overflow-y-auto rounded-[20px] border-2 border-purple-300/70 bg-purple-100/90 p-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {CHARACTERS.map((char) => {
              const unlocked = save.unlockedCharacters.includes(char.id);
              const selected = save.activeCharacterId === char.id;
              const canAfford = save.totalCoins >= char.price;

              return (
                <div
                  key={char.id}
                  className={`flex flex-col justify-between rounded-2xl border-2 bg-white p-3 text-center shadow-md transition-transform hover:-translate-y-0.5 ${
                    selected ? 'border-emerald-400 ring-2 ring-emerald-200' : 'border-purple-100'
                  }`}
                >
                  <div className="flex flex-col items-center">
                    <div
                      className="mb-2 flex h-16 w-16 items-center justify-center rounded-full border-2 border-white shadow-md"
                      style={{
                        background: `linear-gradient(135deg, ${char.badgeColor}, ${char.accentColor})`,
                      }}
                    >
                      <CharacterPortrait characterId={char.id} className="h-14 w-14" />
                    </div>

                    <h2 className="font-display text-base font-bold text-purple-950">
                      {char.name}
                    </h2>
                    <p className="text-[11px] font-semibold text-purple-600">{char.title}</p>
                    <p className="mt-1.5 line-clamp-3 text-[11px] leading-snug text-slate-600">
                      {char.description}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-col gap-1.5">
                    <div className="text-xs font-bold">
                      {selected ? (
                        <span className="text-emerald-600">Em uso agora</span>
                      ) : unlocked ? (
                        <span className="text-purple-600">Desbloqueado</span>
                      ) : (
                        <span className="font-display text-sm text-amber-700 tabular-nums">
                          {char.price} moedas
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!unlocked && !canAfford}
                      onClick={() => onSelectOrUnlock(char)}
                      className={`flex h-9 w-full items-center justify-center gap-1.5 rounded-full border font-display text-xs font-bold shadow-sm transition-all whitespace-nowrap ${
                        selected
                          ? 'border-emerald-600 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white'
                          : unlocked
                          ? 'border-purple-600 bg-gradient-to-b from-purple-500 to-violet-700 text-white hover:brightness-110 active:scale-95'
                          : canAfford
                          ? 'border-rose-600 bg-gradient-to-b from-pink-400 to-rose-600 text-white hover:brightness-110 active:scale-95'
                          : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                      }`}
                    >
                      {selected ? (
                        <>
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                          <span>Selecionado</span>
                        </>
                      ) : unlocked ? (
                        <span>Selecionar</span>
                      ) : (
                        <>
                          {!canAfford && <Lock className="h-3 w-3" />}
                          <span>Desbloquear</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
