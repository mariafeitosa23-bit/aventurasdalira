import { ArrowLeft, CheckCircle2, Lock, Play, Star, Unlock } from 'lucide-react';
import { CHARACTER_MAP } from '../data/characters';
import { WORLD_LIST } from '../data/worlds';
import { SaveData, WorldId } from '../types/game';

interface WorldSelectProps {
  save: SaveData;
  onSelectWorld: (id: WorldId) => void;
  onToggleUnlockAll: () => void;
  onBack: () => void;
}

export function WorldSelect({
  save,
  onSelectWorld,
  onToggleUnlockAll,
  onBack,
}: WorldSelectProps) {
  const charName = CHARACTER_MAP[save.activeCharacterId]?.name ?? 'Lira';

  return (
    <div className="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center bg-slate-950/65 p-4 sm:p-6">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/25 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100"
              aria-label="Voltar"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Selecionar Mundo
              </h2>
              <p className="text-xs text-slate-500">
                Escolha um dos cinco reinos mágicos para explorar com {charName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleUnlockAll}
            className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              save.unlockAllWorlds
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {save.unlockAllWorlds ? (
              <Unlock className="h-4 w-4" />
            ) : (
              <Lock className="h-4 w-4" />
            )}
            <span>
              {save.unlockAllWorlds ? 'Todos os Mundos Liberados' : 'Liberar Todos os Mundos'}
            </span>
          </button>
        </div>

        {/* World Cards */}
        <div className="custom-scroll grid grid-cols-1 gap-4 overflow-y-auto p-6 sm:grid-cols-2 lg:grid-cols-3">
          {WORLD_LIST.map((w) => {
            const prog = save.worlds[w.id];
            const isUnlocked = prog.unlocked || save.unlockAllWorlds;

            return (
              <div
                key={w.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 transition-all ${
                  isUnlocked
                    ? 'border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:shadow-md'
                    : 'border-slate-200/70 bg-slate-100/80 opacity-75'
                }`}
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span
                      className="inline-block h-3.5 w-8 rounded-full"
                      style={{ backgroundColor: w.badgeColor }}
                    />
                    <span className="text-xs font-semibold text-slate-500 font-mono-num">
                      Mundo {w.order}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-bold text-slate-900">
                    {w.name}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-slate-600">{w.subtitle}</p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">
                    {w.description}
                  </p>
                </div>

                <div className="mt-4 border-t border-slate-200/80 pt-3">
                  <div className="mb-3 flex items-center justify-between text-xs text-slate-600 font-mono-num">
                    <div className="flex items-center gap-1">
                      {[0, 1, 2].map((idx) => (
                        <Star
                          key={idx}
                          className={`h-4 w-4 ${
                            idx < prog.bestStars
                              ? 'fill-amber-400 text-amber-500'
                              : 'text-slate-300'
                          }`}
                        />
                      ))}
                    </div>
                    {prog.completed ? (
                      <span className="flex items-center gap-1 font-sans font-semibold text-emerald-600">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Concluído
                      </span>
                    ) : (
                      <span>{prog.bestScore} pts</span>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!isUnlocked}
                    onClick={() => onSelectWorld(w.id)}
                    className={`flex min-h-10 w-full items-center justify-center gap-2 rounded-xl px-4 py-2 font-display text-sm font-bold transition-all whitespace-nowrap ${
                      isUnlocked
                        ? 'bg-slate-900 text-white hover:bg-slate-800 active:scale-95'
                        : 'cursor-not-allowed bg-slate-200 text-slate-400'
                    }`}
                  >
                    {isUnlocked ? (
                      <>
                        <Play className="h-4 w-4 fill-current" />
                        <span>Explorar</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-4 w-4" />
                        <span>Vença o Mundo {w.order - 1}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
