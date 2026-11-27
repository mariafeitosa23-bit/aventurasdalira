import { ArrowRight, Coins, Home, RotateCcw, Star, Trophy } from 'lucide-react';

interface ResultModalProps {
  type: 'victory' | 'defeat';
  characterName: string;
  worldName: string;
  isFinalWorld: boolean;
  coins: number;
  stars: number;
  score: number;
  onNextWorld?: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}

export function ResultModal({
  type,
  characterName,
  worldName,
  isFinalWorld,
  coins,
  stars,
  score,
  onNextWorld,
  onRestart,
  onMainMenu,
}: ResultModalProps) {
  const isVictory = type === 'victory';

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-end justify-center p-4 pb-8 sm:items-center sm:p-6">
      <div className="w-full max-w-md rounded-3xl border border-white/40 bg-white/95 p-6 shadow-2xl">
        <div className="text-center">
          <div
            className={`mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl ${
              isVictory ? 'bg-amber-100 text-amber-600' : 'bg-rose-100 text-rose-600'
            }`}
          >
            <Trophy className="h-7 w-7" />
          </div>

          <h2 className="font-display text-2xl font-bold text-slate-900">
            {isVictory
              ? isFinalWorld
                ? 'Reino Mágico Salvo!'
                : 'Mundo Concluído!'
              : 'Fim de Tentativa'}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {isVictory
              ? isFinalWorld
                ? `${characterName} derrotou o Rei Feiticeiro e trouxe paz para todo o Reino Mágico!`
                : `Você superou todos os desafios de ${worldName}!`
              : `${characterName} perdeu todas as vidas em ${worldName}. Tente novamente!`}
          </p>
        </div>

        {/* Summary Stats */}
        <div className="my-5 grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-center">
          <div>
            <div className="text-xs font-medium text-slate-500">Moedas</div>
            <div className="mt-1 flex items-center justify-center gap-1 font-mono-num text-base font-bold text-amber-600">
              <Coins className="h-4 w-4" />
              <span>+{coins}</span>
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Estrelas</div>
            <div className="mt-1 flex items-center justify-center gap-1 font-mono-num text-base font-bold text-indigo-600">
              <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
              <span>{stars}/3</span>
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Pontos</div>
            <div className="mt-1 font-mono-num text-base font-bold text-slate-900">
              {score}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2.5">
          {isVictory && !isFinalWorld && onNextWorld && (
            <button
              type="button"
              onClick={onNextWorld}
              className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 font-display text-base font-bold text-white shadow transition-all hover:bg-emerald-600 active:scale-95"
            >
              <span>Próximo Mundo</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          )}

          <button
            type="button"
            onClick={onRestart}
            className="flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-rose-500 px-5 py-2.5 font-display text-sm font-bold text-white shadow transition-all hover:bg-rose-600 active:scale-95"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{isVictory ? 'Jogar Novamente' : 'Tentar Novamente'}</span>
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
