import React, { useRef, useState } from 'react';
import {
  ArrowUp,
  Coins,
  Gamepad2,
  Heart,
  Pause,
  Shield,
  Star,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { CharacterId, HUDState } from '../types/game';
import { CharacterPortrait } from './CharacterPortrait';

interface HUDProps {
  hud: HUDState;
  characterId: CharacterId;
  worldName: string;
  muted: boolean;
  showTouch: boolean;
  onToggleTouch: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onJoystick: (x: number, y: number) => void;
  onJump: (pressed: boolean) => void;
  onSprint: (sprinting: boolean) => void;
}

export function HUD({
  hud,
  characterId,
  worldName,
  muted,
  showTouch,
  onToggleTouch,
  onToggleMute,
  onPause,
  onJoystick,
  onJump,
  onSprint,
}: HUDProps) {
  const joyRef = useRef<HTMLDivElement | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const [sprintLocked, setSprintLocked] = useState(false);

  const handleJoyMove = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    onJoystick(dx / maxR, dy / maxR);
  };

  const resetJoy = () => {
    setJoyKnob({ x: 0, y: 0 });
    onJoystick(0, 0);
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-3 sm:p-5">
      {/* Top HUD Bar */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        {/* Top-Left: Character Portrait + Hearts + Coin Counter + Power-ups */}
        <div className="flex flex-col gap-2">
          <div className="pointer-events-auto flex items-center gap-2.5 rounded-3xl border-2 border-white/70 bg-rose-950/75 py-1.5 pl-1.5 pr-3.5 text-white shadow-xl">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-white bg-gradient-to-b from-sky-300 to-pink-200 shadow-lg">
              <CharacterPortrait characterId={characterId} className="h-11 w-11" />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-1" aria-label={`Vidas: ${hud.lives}`}>
                {Array.from({ length: hud.maxLives }).map((_, i) => (
                  <Heart
                    key={i}
                    className={`h-4 w-4 sm:h-5 sm:w-5 transition-transform ${
                      i < hud.lives
                        ? 'fill-pink-400 text-pink-200 scale-100'
                        : 'fill-rose-950 text-rose-800 scale-90'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold font-mono-num">
                <div className="flex items-center gap-1 text-amber-300" title="Moedas">
                  <Coins className="h-4 w-4 text-amber-400" />
                  <span>{hud.levelCoins}</span>
                </div>
                {hud.hasShield && (
                  <div className="flex items-center gap-1 text-sky-300">
                    <Shield className="h-3.5 w-3.5 fill-sky-400/35" />
                    <span className="text-[11px]">Escudo</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {hud.activePowerUps.length > 0 && (
            <div className="flex flex-col gap-1.5">
              {hud.activePowerUps.map((p) => (
                <div
                  key={p.type}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/30 bg-slate-950/85 px-3 py-1 text-xs font-semibold text-white shadow"
                >
                  <span style={{ color: p.color }}>{p.label}</span>
                  <span className="font-mono-num text-slate-200">{Math.ceil(p.remaining)}s</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top-Center: Star Counter + World/Boss Bar + Toast */}
        <div className="flex flex-col items-center gap-2">
          <div className="flex items-center gap-2.5 rounded-full border-2 border-white/75 bg-purple-950/75 px-4 py-1.5 text-sm font-bold text-white shadow-xl">
            <div className="flex items-center gap-1.5 text-amber-300 font-mono-num" title="Estrelas">
              <Star className="h-5 w-5 fill-amber-400 text-amber-300" />
              <span>
                {hud.starsCollected}/{hud.totalStars}
              </span>
            </div>
            <span className="hidden md:inline text-white/40" aria-hidden="true">|</span>
            <span className="hidden md:inline text-xs font-semibold text-pink-100">
              {worldName}
              {hud.checkpointReached && <span className="text-emerald-300"> · Checkpoint</span>}
            </span>
          </div>

          {hud.bossActive && hud.bossName && (
            <div className="w-56 sm:w-80 rounded-2xl border-2 border-rose-300/70 bg-slate-950/90 px-4 py-2 text-white shadow-xl">
              <div className="mb-1 flex items-center justify-between text-xs font-bold">
                <span className="text-rose-300 truncate">{hud.bossName}</span>
                <span className="font-mono-num text-amber-300">
                  {hud.bossHp}/{hud.bossMaxHp}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-rose-500 transition-all duration-200"
                  style={{ width: `${(hud.bossHp / hud.bossMaxHp) * 100}%` }}
                />
              </div>
            </div>
          )}

          {hud.toastMessage && (
            <div className="rounded-2xl border-2 border-amber-300/80 bg-slate-950/90 px-4 py-1.5 text-center text-xs sm:text-sm font-semibold text-amber-200 shadow-xl">
              {hud.toastMessage}
            </div>
          )}
        </div>

        {/* Top-Right: Touch Toggle, Mute & Glossy Pink Pause Button */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTouch}
            aria-label="Alternar controles na tela"
            title="Controles na Tela"
            className={`flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border-2 transition-transform active:scale-95 shadow-lg ${
              showTouch
                ? 'border-pink-200 bg-pink-500/80 text-white'
                : 'border-white/50 bg-slate-900/75 text-white hover:bg-slate-800'
            }`}
          >
            <Gamepad2 className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Ativar som' : 'Silenciar'}
            className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border-2 border-white/60 bg-purple-900/75 text-white shadow-lg transition-transform hover:bg-purple-800 active:scale-95"
          >
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pausar jogo"
            className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border-2 border-white bg-gradient-to-b from-pink-400 to-rose-500 text-white shadow-xl transition-transform hover:brightness-110 active:scale-95"
          >
            <Pause className="h-5 w-5 fill-white" />
          </button>
        </div>
      </div>

      {/* Bottom Controls: Circular Translucent Pink Movement & Jump Buttons */}
      <div className="flex items-end justify-between gap-4">
        {showTouch ? (
          <>
            {/* Virtual Translucent Pink Movement Joystick */}
            <div
              ref={joyRef}
              onPointerDown={(e) => {
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                handleJoyMove(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (e.buttons > 0) handleJoyMove(e.clientX, e.clientY);
              }}
              onPointerUp={resetJoy}
              onPointerCancel={resetJoy}
              className="pointer-events-auto relative flex h-28 w-28 sm:h-32 sm:w-32 items-center justify-center rounded-full border-2 border-pink-200/80 bg-pink-500/40 shadow-xl touch-none"
              aria-label="Controle de movimento"
            >
              {/* Subtle directional guide dots */}
              <span className="pointer-events-none absolute top-2 text-[10px] font-bold text-white/75">▲</span>
              <span className="pointer-events-none absolute bottom-2 text-[10px] font-bold text-white/75">▼</span>
              <span className="pointer-events-none absolute left-2.5 text-[10px] font-bold text-white/75">◀</span>
              <span className="pointer-events-none absolute right-2.5 text-[10px] font-bold text-white/75">▶</span>
              <div
                className="h-12 w-12 sm:h-14 sm:w-14 rounded-full border-2 border-white bg-gradient-to-b from-pink-200 to-pink-400 shadow-lg"
                style={{
                  transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
                }}
              />
            </div>

            {/* Translucent Pink Sprint & Jump Buttons */}
            <div className="pointer-events-auto flex items-end gap-3">
              <button
                type="button"
                onClick={() => {
                  const next = !sprintLocked;
                  setSprintLocked(next);
                  onSprint(next);
                }}
                aria-label="Correr"
                className={`flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 font-display text-xs font-bold shadow-xl transition-transform active:scale-95 ${
                  sprintLocked
                    ? 'border-amber-200 bg-amber-400/90 text-slate-950'
                    : 'border-pink-200/80 bg-pink-500/45 text-white'
                }`}
              >
                <Zap className="h-6 w-6" />
                <span>Correr</span>
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  onJump(true);
                }}
                onPointerUp={() => onJump(false)}
                onPointerCancel={() => onJump(false)}
                aria-label="Pular"
                className="flex h-20 w-20 sm:h-24 sm:w-24 flex-col items-center justify-center rounded-full border-2 border-white/90 bg-pink-500/60 font-display text-sm font-bold text-white shadow-xl transition-transform hover:bg-pink-500/75 active:scale-95"
              >
                <ArrowUp className="h-8 w-8 stroke-[3]" />
                <span>Pular</span>
              </button>
            </div>
          </>
        ) : (
          <div className="mx-auto rounded-full border border-white/30 bg-slate-950/75 px-4 py-1.5 text-xs font-medium text-slate-100 shadow">
            WASD ou Setas: Mover · Espaço: Pular (2x) · Shift: Correr · Q/E ou Arrastar: Câmera · Esc: Pausa
          </div>
        )}
      </div>
    </div>
  );
}
