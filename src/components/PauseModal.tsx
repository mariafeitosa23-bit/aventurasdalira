import { Compass, Home, Play, RotateCcw } from 'lucide-react';
import { CHARACTERS } from '../data/characters';
import { CharacterDef, CharacterId } from '../types/game';
import { CharacterPortrait } from './CharacterPortrait';

interface PauseModalProps {
  worldName: string;
  activeCharacterId: CharacterId;
  unlockedCharacters: CharacterId[];
  onSwitchCharacter: (char: CharacterDef) => void;
  onResume: () => void;
  onRestart: () => void;
  onSelectWorld: () => void;
  onMainMenu: () => void;
}

export function PauseModal({
  worldName,
  activeCharacterId,
  unlockedCharacters,
  onSwitchCharacter,
  onResume,
  onRestart,
  onSelectWorld,
  onMainMenu,
}: PauseModalProps) {
  const unlockedList = CHARACTERS.filter((c) => unlockedCharacters.includes(c.id));

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-slate-950/70 p-4">
      <div className="w-full max-w-sm rounded-3xl border border-white/25 bg-white p-6 shadow-2xl">
        <div className="mb-4 text-center">
          <h2 className="font-display text-2xl font-bold text-slate-900">Jogo Pausado</h2>
          <p className="mt-1 text-xs font-medium text-slate-500">{worldName}</p>
        </div>

        {/* Quick In-Level Character Switcher */}
        <div className="mb-4 rounded-2xl border border-purple-100 bg-purple-50/70 p-3">
          <p className="mb-2 text-center font-display text-xs font-bold text-purple-900">
            Trocar Personagem Agora
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {unlockedList.map((char) => {
              const active = char.id === activeCharacterId;
              return (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => onSwitchCharacter(char)}
                  title={`Jogar com ${char.name}`}
                  className={`flex flex-col items-center gap-0.5 rounded-xl border-2 px-2 py-1.5 transition-all ${
                    active
                      ? 'border-emerald-500 bg-emerald-50 shadow-sm scale-105'
                      : 'border-white bg-white hover:border-purple-300'
                  }`}
                >
                  <CharacterPortrait characterId={char.id} className="h-8 w-8" />
                  <span className="font-display text-[11px] font-bold text-slate-800">
                    {char.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-rose-500 px-5 py-3 font-display text-base font-bold text-white shadow transition-all hover:bg-rose-600 active:scale-95"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>Continuar</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-2.5 font-display text-sm font-bold text-slate-800 transition-colors hover:bg-slate-100"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reiniciar Fase</span>
          </button>

          <button
            type="button"
            onClick={onSelectWorld}
            className="flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-2.5 font-display text-sm font-bold text-slate-800 transition-colors hover:bg-slate-100"
          >
            <Compass className="h-4 w-4" />
            <span>Selecionar Mundo</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-2.5 font-display text-sm font-bold text-slate-700 transition-colors hover:bg-slate-100"
          >
            <Home className="h-4 w-4" />
            <span>Menu Inicial</span>
          </button>
        </div>
      </div>
    </div>
  );
}
