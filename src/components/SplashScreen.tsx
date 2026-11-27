import { useEffect, useState } from 'react';
import { Compass, Gamepad2, Lock, Settings, Unlock, Users, Volume2, VolumeX, X } from 'lucide-react';
import { SaveData } from '../types/game';

interface SplashScreenProps {
  save: SaveData;
  muted: boolean;
  showTouch: boolean;
  onPlay: () => void;
  onOpenWorlds: () => void;
  onOpenCharacters: () => void;
  onOpenShop: () => void;
  onToggleMute: () => void;
  onToggleTouch: () => void;
  onToggleUnlockAll: () => void;
}

export function SplashScreen({
  save,
  muted,
  showTouch,
  onPlay,
  onOpenWorlds,
  onOpenCharacters,
  onOpenShop,
  onToggleMute,
  onToggleTouch,
  onToggleUnlockAll,
}: SplashScreenProps) {
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showSettings) {
        if (e.code === 'Escape') setShowSettings(false);
        return;
      }
      if (e.code === 'Enter') {
        onPlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onPlay, showSettings]);

  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-sky-500 via-sky-600 to-indigo-950">
      {/* 16:9 Art Stage with Interactive Hotspots Aligned to Artwork Buttons */}
      <div className="relative aspect-video w-full max-h-full max-w-[177.78vh] select-none shadow-2xl">
        <img
          src="/assets/aistudio/Tela_de_Aventura_do_Mundo_M_gico_1__fbd92f81.png"
          alt="Mundo Mágico — Tela inicial de Aventuras de Lira"
          className="h-full w-full object-fill"
          draggable={false}
        />

        {/* Jogar button hotspot */}
        <button
          type="button"
          onClick={onPlay}
          aria-label="Jogar — Entrar no jogo"
          title="Entrar no jogo"
          style={{ left: '62.5%', top: '46%', width: '25.6%', height: '11.5%' }}
          className="absolute cursor-pointer rounded-full transition-all duration-150 hover:bg-white/15 hover:ring-4 hover:ring-amber-300/80 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 active:scale-95"
        />

        {/* Loja button hotspot */}
        <button
          type="button"
          onClick={onOpenShop}
          aria-label="Loja e Roupas"
          title="Abrir Loja e Guarda-Roupa 3D"
          style={{ left: '65.3%', top: '59.7%', width: '20%', height: '10%' }}
          className="absolute cursor-pointer rounded-full transition-all duration-150 hover:bg-white/15 hover:ring-4 hover:ring-purple-200/80 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-purple-200 active:scale-95"
        />

        {/* Personagens button directly below Loja */}
        <button
          type="button"
          onClick={onOpenCharacters}
          aria-label="Personagens"
          title="Escolher ou desbloquear personagem"
          style={{ left: '65.3%', top: '71.7%', width: '20%', height: '9.8%' }}
          className="absolute flex cursor-pointer items-center justify-center gap-[0.45vw] rounded-full border-2 border-violet-200 bg-gradient-to-b from-fuchsia-500 via-purple-600 to-indigo-700 px-2 font-display text-[clamp(10px,min(1.5vw,2.6vh),22px)] font-bold text-white shadow-[0_4px_0_#3b0764,0_8px_16px_rgba(0,0,0,0.35)] transition-all duration-150 hover:brightness-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-fuchsia-200 active:translate-y-0.5 active:scale-95"
        >
          <Users className="h-[clamp(12px,min(1.65vw,2.9vh),24px)] w-[clamp(12px,min(1.65vw,2.9vh),24px)] shrink-0 drop-shadow" />
          <span className="truncate drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]">Personagens</span>
        </button>

        {/* Configurações button in the slot below Personagens */}
        <button
          type="button"
          onClick={() => setShowSettings(true)}
          aria-label="Configurações"
          title="Abrir Configurações"
          style={{ left: '65.3%', top: '83.3%', width: '20%', height: '9.8%' }}
          className="absolute flex cursor-pointer items-center justify-center gap-[0.45vw] rounded-full border-2 border-sky-200 bg-gradient-to-b from-sky-400 via-blue-500 to-blue-700 px-2 font-display text-[clamp(10px,min(1.5vw,2.6vh),22px)] font-bold text-white shadow-[0_4px_0_#1e3a8a,0_8px_16px_rgba(0,0,0,0.35)] transition-all duration-150 hover:brightness-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-200 active:translate-y-0.5 active:scale-95"
        >
          <Settings className="h-[clamp(12px,min(1.65vw,2.9vh),24px)] w-[clamp(12px,min(1.65vw,2.9vh),24px)] shrink-0 drop-shadow" />
          <span className="truncate drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]">Configurações</span>
        </button>

        {/* Bottom dock keeping only Mundos */}
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center rounded-2xl border border-white/35 bg-slate-950/75 p-1.5 shadow-xl sm:bottom-4">
          <button
            type="button"
            onClick={onOpenWorlds}
            className="flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-1.5 font-display text-xs font-bold text-white transition-colors hover:bg-sky-600 whitespace-nowrap sm:text-sm"
          >
            <Compass className="h-4 w-4" />
            <span>Mundos</span>
          </button>
        </div>
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="w-full max-w-md rounded-3xl border border-white/25 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="font-display text-xl font-bold text-slate-900">Configurações</h2>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200"
                aria-label="Fechar configurações"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={onToggleMute}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-100"
              >
                <span className="flex items-center gap-2.5">
                  {muted ? <VolumeX className="h-4 w-4 text-rose-500" /> : <Volume2 className="h-4 w-4 text-emerald-600" />}
                  <span>Música e Efeitos Sonoros</span>
                </span>
                <span className="text-xs font-bold text-slate-500">
                  {muted ? 'Desativado' : 'Ativado'}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleTouch}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-100"
              >
                <span className="flex items-center gap-2.5">
                  <Gamepad2 className="h-4 w-4 text-sky-600" />
                  <span>Controles na Tela (Celular)</span>
                </span>
                <span className="text-xs font-bold text-slate-500">
                  {showTouch ? 'Visível' : 'Automático'}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleUnlockAll}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-100"
              >
                <span className="flex items-center gap-2.5">
                  {save.unlockAllWorlds ? (
                    <Unlock className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Lock className="h-4 w-4 text-amber-600" />
                  )}
                  <span>Liberar Todos os 5 Mundos</span>
                </span>
                <span className="text-xs font-bold text-slate-500">
                  {save.unlockAllWorlds ? 'Liberado' : 'Progressão'}
                </span>
              </button>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600">
                <p className="font-bold text-slate-800">Controles no Computador:</p>
                <p className="mt-1">
                  WASD ou Setas para mover · Espaço para pular (2x para pulo duplo) · Shift para correr · Q/E ou arrastar o mouse para girar a câmera.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowSettings(false)}
              className="mt-5 w-full rounded-2xl bg-slate-900 py-3 font-display text-sm font-bold text-white hover:bg-slate-800"
            >
              Concluir
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
