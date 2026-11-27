import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { CharacterSelectModal } from './components/CharacterSelectModal';
import { HUD } from './components/HUD';
import { MainMenu } from './components/MainMenu';
import { PauseModal } from './components/PauseModal';
import { ResultModal } from './components/ResultModal';
import { ShopModal } from './components/ShopModal';
import { SplashScreen } from './components/SplashScreen';
import { WorldSelect } from './components/WorldSelect';
import { CHARACTER_MAP, DEFAULT_UNLOCKED_CHARACTERS } from './data/characters';
import { DEFAULT_CUSTOMIZATION, DEFAULT_UNLOCKED_ITEMS, SHOP_ITEMS } from './data/customization';
import { WORLD_LIST, WORLDS } from './data/worlds';
import { GameEngine } from './three/GameEngine';
import { CharacterDef, CharacterId, GameScreen, HUDState, SaveData, ShopItem, WorldId } from './types/game';

const SAVE_KEY = 'aventuras_de_lira_save_v1';

function createInitialSave(): SaveData {
  return {
    totalCoins: 240,
    totalScore: 0,
    unlockedItems: [...DEFAULT_UNLOCKED_ITEMS],
    equipped: { ...DEFAULT_CUSTOMIZATION },
    activeCharacterId: 'lira',
    unlockedCharacters: [...DEFAULT_UNLOCKED_CHARACTERS],
    characterOutfits: {
      lira: { ...DEFAULT_CUSTOMIZATION },
    },
    unlockAllWorlds: false,
    worlds: {
      flowers: { unlocked: true, completed: false, bestStars: 0, bestScore: 0 },
      volcano: { unlocked: false, completed: false, bestStars: 0, bestScore: 0 },
      ice: { unlocked: false, completed: false, bestStars: 0, bestScore: 0 },
      enchanted: { unlocked: false, completed: false, bestStars: 0, bestScore: 0 },
      castle: { unlocked: false, completed: false, bestStars: 0, bestScore: 0 },
    },
  };
}

function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialSave();
    const parsed = JSON.parse(raw) as SaveData & { v4CoverLook?: boolean };
    if (!parsed.worlds || !parsed.equipped) return createInitialSave();

    const activeCharacterId: CharacterId =
      parsed.activeCharacterId && CHARACTER_MAP[parsed.activeCharacterId]
        ? parsed.activeCharacterId
        : 'lira';
    const baseCharOutfit = CHARACTER_MAP[activeCharacterId]?.outfit ?? DEFAULT_CUSTOMIZATION;

    const isLegacyOutfit = !parsed.equipped.topStyle;
    let equipped = isLegacyOutfit
      ? { ...baseCharOutfit }
      : { ...baseCharOutfit, ...parsed.equipped };

    if (
      activeCharacterId === 'lira' &&
      !parsed.v4CoverLook &&
      equipped.topStyle === 'hoodieStar' &&
      equipped.topColor === '#ffffff' &&
      equipped.bottomStyle === 'pleatedSkirt'
    ) {
      equipped = {
        ...equipped,
        topColor: DEFAULT_CUSTOMIZATION.topColor,
        topAccentColor: DEFAULT_CUSTOMIZATION.topAccentColor,
        bottomColor: DEFAULT_CUSTOMIZATION.bottomColor,
        bottomAccentColor: DEFAULT_CUSTOMIZATION.bottomAccentColor,
      };
    }

    equipped = {
      ...equipped,
      characterId: activeCharacterId,
      skinColor: equipped.skinColor ?? baseCharOutfit.skinColor,
      eyeColor: equipped.eyeColor ?? baseCharOutfit.eyeColor,
      tailKind: equipped.tailKind ?? baseCharOutfit.tailKind ?? 'none',
    };

    const unlockedItems = Array.from(
      new Set([...DEFAULT_UNLOCKED_ITEMS, ...(parsed.unlockedItems ?? [])])
    );

    const unlockedCharacters = Array.from(
      new Set([...DEFAULT_UNLOCKED_CHARACTERS, ...(parsed.unlockedCharacters ?? [])])
    ).filter((id): id is CharacterId => Boolean(CHARACTER_MAP[id]));

    const characterOutfits = {
      ...(parsed.characterOutfits ?? {}),
      [activeCharacterId]: equipped,
    };

    const nextSave = {
      ...createInitialSave(),
      ...parsed,
      activeCharacterId,
      unlockedCharacters,
      characterOutfits,
      equipped,
      unlockedItems,
      v4CoverLook: true,
    } as SaveData;
    return nextSave;
  } catch {
    return createInitialSave();
  }
}

const INITIAL_HUD: HUDState = {
  lives: 5,
  maxLives: 5,
  coins: 0,
  levelCoins: 0,
  starsCollected: 0,
  totalStars: 3,
  score: 0,
  activePowerUps: [],
  hasShield: false,
  bossName: null,
  bossHp: 0,
  bossMaxHp: 1,
  bossActive: false,
  bossDefeated: false,
  checkpointReached: false,
  toastMessage: null,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [screen, setScreen] = useState<GameScreen>('splash');
  const [activeWorldId, setActiveWorldId] = useState<WorldId>('flowers');
  const [hud, setHud] = useState<HUDState>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);
  const [showTouch, setShowTouch] = useState(true);
  const [lastResult, setLastResult] = useState<{ coins: number; stars: number; score: number }>({
    coins: 0,
    stars: 0,
    score: 0,
  });

  // Persist save changes
  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {
      // ignore storage quota errors
    }
    engineRef.current?.setTotalCoinsBank(save.totalCoins);
  }, [save]);

  // Ref callbacks for stable WebGL lifecycle
  const handleWorldCompleteRef = useRef<(res: { worldId: WorldId; coins: number; stars: number; score: number }) => void>(() => {});
  const handleGameOverRef = useRef<(res: { worldId: WorldId; coins: number; score: number }) => void>(() => {});

  handleWorldCompleteRef.current = ({ worldId, coins, stars, score }) => {
    setLastResult({ coins, stars, score });
    setScreen('victory');
    setSave((prev) => {
      const idx = WORLD_LIST.findIndex((w) => w.id === worldId);
      const nextWorld = idx >= 0 && idx + 1 < WORLD_LIST.length ? WORLD_LIST[idx + 1].id : null;
      const curProg = prev.worlds[worldId];
      const nextWorlds = {
        ...prev.worlds,
        [worldId]: {
          unlocked: true,
          completed: true,
          bestStars: Math.max(curProg.bestStars, stars),
          bestScore: Math.max(curProg.bestScore, score),
        },
      };
      if (nextWorld) {
        nextWorlds[nextWorld] = {
          ...prev.worlds[nextWorld],
          unlocked: true,
        };
      }
      return {
        ...prev,
        totalCoins: prev.totalCoins + coins,
        totalScore: prev.totalScore + score,
        worlds: nextWorlds,
      };
    });
  };

  handleGameOverRef.current = ({ coins, score }) => {
    setLastResult({ coins, stars: 0, score });
    setScreen('defeat');
    soundEngine.stopMusic();
    setSave((prev) => ({
      ...prev,
      totalCoins: prev.totalCoins + coins,
    }));
  };

  // Mount Three.js GameEngine once
  useEffect(() => {
    const el = canvasMountRef.current;
    if (!el) return;

    const engine = new GameEngine(el, save.equipped, save.totalCoins, {
      onHudUpdate: (nextHud) => setHud(nextHud),
      onWorldComplete: (res) => handleWorldCompleteRef.current(res),
      onGameOver: (res) => handleGameOverRef.current(res),
    });
    engineRef.current = engine;

    return () => {
      soundEngine.stopMusic();
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pause shortcut (Esc / P)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (screen === 'playing') {
          engineRef.current?.setMode('paused');
          setScreen('paused');
        } else if (screen === 'paused') {
          engineRef.current?.setMode('playing');
          setScreen('playing');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen]);

  const startWorld = useCallback((worldId: WorldId) => {
    soundEngine.playClick();
    setActiveWorldId(worldId);
    setScreen('playing');
    engineRef.current?.startWorld(worldId);
    soundEngine.startMusic(worldId);
  }, []);

  const handleStartPlay = () => {
    // Pick highest unlocked incomplete world, or World 1
    const target =
      WORLD_LIST.find((w) => save.worlds[w.id].unlocked && !save.worlds[w.id].completed) ??
      WORLD_LIST[0];
    startWorld(target.id);
  };

  const handleOpenShop = () => {
    soundEngine.playClick();
    setScreen('shop');
    engineRef.current?.enterShowcase('shop');
    soundEngine.startMusic('menu');
  };

  const handleOpenCharacters = () => {
    soundEngine.playClick();
    setScreen('characterSelect');
    engineRef.current?.enterShowcase('characterSelect');
    soundEngine.startMusic('menu');
  };

  const handleSelectOrUnlockCharacter = (char: CharacterDef, celebrate = true) => {
    setSave((prev) => {
      const unlocked = prev.unlockedCharacters.includes(char.id);
      if (!unlocked && prev.totalCoins < char.price) return prev;

      if (unlocked) {
        soundEngine.playClick();
      } else {
        soundEngine.playPowerUp();
      }

      const nextCoins = unlocked ? prev.totalCoins : prev.totalCoins - char.price;
      const nextUnlockedCharacters = unlocked
        ? prev.unlockedCharacters
        : [...prev.unlockedCharacters, char.id];

      const savedOutfit = prev.characterOutfits?.[char.id];
      const nextEquipped = {
        ...char.outfit,
        ...(savedOutfit ?? {}),
        characterId: char.id,
        skinColor: char.outfit.skinColor,
        eyeColor: char.outfit.eyeColor,
        tailKind: char.outfit.tailKind ?? 'none',
      };

      engineRef.current?.updateCustomization(nextEquipped, celebrate);

      return {
        ...prev,
        totalCoins: nextCoins,
        activeCharacterId: char.id,
        unlockedCharacters: nextUnlockedCharacters,
        equipped: nextEquipped,
        characterOutfits: {
          ...prev.characterOutfits,
          [prev.activeCharacterId]: prev.equipped,
          [char.id]: nextEquipped,
        },
      };
    });
  };

  const handleOpenWorlds = () => {
    soundEngine.playClick();
    setScreen('worldSelect');
  };

  const handleReturnMenu = () => {
    soundEngine.playClick();
    setScreen('splash');
    engineRef.current?.enterShowcase('showcase');
    soundEngine.startMusic('menu');
  };

  const handleBuyOrEquip = (item: ShopItem) => {
    setSave((prev) => {
      const unlocked = prev.unlockedItems.includes(item.id);
      if (!unlocked && prev.totalCoins < item.price) return prev;
      if (unlocked) {
        soundEngine.playClick();
      } else {
        soundEngine.playPowerUp();
      }
      const nextCoins = unlocked ? prev.totalCoins : prev.totalCoins - item.price;
      const nextUnlocked = unlocked ? prev.unlockedItems : [...prev.unlockedItems, item.id];
      const charBase = CHARACTER_MAP[prev.activeCharacterId]?.outfit ?? DEFAULT_CUSTOMIZATION;
      const nextEquipped = {
        ...prev.equipped,
        ...item.apply,
        characterId: prev.activeCharacterId,
        skinColor: prev.equipped.skinColor ?? charBase.skinColor,
        eyeColor: prev.equipped.eyeColor ?? charBase.eyeColor,
        tailKind: prev.equipped.tailKind ?? charBase.tailKind ?? 'none',
      };
      engineRef.current?.updateCustomization(nextEquipped, true);
      return {
        ...prev,
        totalCoins: nextCoins,
        unlockedItems: nextUnlocked,
        equipped: nextEquipped,
        characterOutfits: {
          ...prev.characterOutfits,
          [prev.activeCharacterId]: nextEquipped,
        },
      };
    });
  };

  const handleRandomMix = () => {
    soundEngine.playStar();
    setSave((prev) => {
      const unlockedSet = new Set(prev.unlockedItems);
      const pickRandom = (cats: ShopItem['category'][]) => {
        const pool = SHOP_ITEMS.filter((i) => cats.includes(i.category) && unlockedSet.has(i.id));
        if (pool.length === 0) return null;
        return pool[Math.floor(Math.random() * pool.length)];
      };

      const pieces = [
        pickRandom(['penteados']),
        pickRandom(['blusas']),
        pickRandom(['saias', 'shorts']),
        pickRandom(['sapatos']),
        pickRandom(['lacos']),
        pickRandom(['mochilas']),
        pickRandom(['acessorios']),
      ];

      const charBase = CHARACTER_MAP[prev.activeCharacterId]?.outfit ?? DEFAULT_CUSTOMIZATION;
      let nextEquipped = { ...prev.equipped };
      for (const piece of pieces) {
        if (piece) {
          nextEquipped = { ...nextEquipped, ...piece.apply };
        }
      }
      nextEquipped = {
        ...nextEquipped,
        characterId: prev.activeCharacterId,
        skinColor: prev.equipped.skinColor ?? charBase.skinColor,
        eyeColor: prev.equipped.eyeColor ?? charBase.eyeColor,
        tailKind: prev.equipped.tailKind ?? charBase.tailKind ?? 'none',
      };
      engineRef.current?.updateCustomization(nextEquipped, true);
      return {
        ...prev,
        equipped: nextEquipped,
        characterOutfits: {
          ...prev.characterOutfits,
          [prev.activeCharacterId]: nextEquipped,
        },
      };
    });
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
    if (!next) {
      soundEngine.playClick();
      soundEngine.startMusic(screen === 'playing' ? activeWorldId : 'menu');
    }
  };

  const currentWorld = WORLDS[activeWorldId];
  const nextWorldObj = WORLD_LIST.find((w) => w.order === currentWorld.order + 1);
  const activeCharacterName = CHARACTER_MAP[save.activeCharacterId]?.name ?? 'Lira';

  return (
    <div className="relative h-full w-full overflow-hidden bg-sky-950">
      {/* Isolated WebGL Viewport Container */}
      <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

      {/* UI Overlays */}
      {screen === 'splash' && (
        <SplashScreen
          save={save}
          muted={muted}
          showTouch={showTouch}
          onPlay={handleStartPlay}
          onOpenWorlds={handleOpenWorlds}
          onOpenCharacters={handleOpenCharacters}
          onOpenShop={handleOpenShop}
          onToggleMute={handleToggleMute}
          onToggleTouch={() => setShowTouch((v) => !v)}
          onToggleUnlockAll={() => {
            soundEngine.playClick();
            setSave((prev) => ({ ...prev, unlockAllWorlds: !prev.unlockAllWorlds }));
          }}
        />
      )}

      {screen === 'menu' && (
        <MainMenu
          save={save}
          muted={muted}
          onToggleMute={handleToggleMute}
          onStartPlay={handleStartPlay}
          onOpenWorlds={handleOpenWorlds}
          onOpenCharacters={handleOpenCharacters}
          onOpenShop={handleOpenShop}
          onOpenSplash={() => {
            soundEngine.playClick();
            setScreen('splash');
          }}
        />
      )}

      {screen === 'worldSelect' && (
        <WorldSelect
          save={save}
          onSelectWorld={(id) => startWorld(id)}
          onToggleUnlockAll={() => {
            soundEngine.playClick();
            setSave((prev) => ({ ...prev, unlockAllWorlds: !prev.unlockAllWorlds }));
          }}
          onBack={handleReturnMenu}
        />
      )}

      {screen === 'characterSelect' && (
        <CharacterSelectModal
          save={save}
          onSelectOrUnlock={(char) => handleSelectOrUnlockCharacter(char, true)}
          onOpenShop={handleOpenShop}
          onBack={handleReturnMenu}
          onSetView={(view) => {
            soundEngine.playClick();
            engineRef.current?.setShopView(view);
          }}
          onRotate={(delta) => {
            soundEngine.playClick();
            engineRef.current?.rotateShopBy(delta);
          }}
          onToggleAutoSpin={(auto) => {
            soundEngine.playClick();
            engineRef.current?.setShopAutoSpin(auto);
          }}
          onCelebrate={() => {
            soundEngine.playStar();
            engineRef.current?.triggerShopCelebrate();
          }}
        />
      )}

      {screen === 'shop' && (
        <ShopModal
          save={save}
          onBuyOrEquip={handleBuyOrEquip}
          onBack={handleReturnMenu}
          onOpenCharacters={handleOpenCharacters}
          onSetView={(view) => {
            soundEngine.playClick();
            engineRef.current?.setShopView(view);
          }}
          onRotate={(delta) => {
            soundEngine.playClick();
            engineRef.current?.rotateShopBy(delta);
          }}
          onToggleAutoSpin={(auto) => {
            soundEngine.playClick();
            engineRef.current?.setShopAutoSpin(auto);
          }}
          onCelebrate={() => {
            soundEngine.playStar();
            engineRef.current?.triggerShopCelebrate();
          }}
          onRandomMix={handleRandomMix}
        />
      )}

      {(screen === 'playing' || screen === 'paused') && (
        <HUD
          hud={hud}
          characterId={save.activeCharacterId}
          worldName={currentWorld.name}
          muted={muted}
          showTouch={showTouch}
          onToggleTouch={() => setShowTouch((v) => !v)}
          onToggleMute={handleToggleMute}
          onPause={() => {
            soundEngine.playClick();
            engineRef.current?.setMode('paused');
            setScreen('paused');
          }}
          onJoystick={(x, y) => engineRef.current?.setTouchJoystick(x, y)}
          onJump={(pressed) => engineRef.current?.triggerTouchJump(pressed)}
          onSprint={(sprinting) => engineRef.current?.setTouchSprint(sprinting)}
        />
      )}

      {screen === 'paused' && (
        <PauseModal
          worldName={currentWorld.name}
          activeCharacterId={save.activeCharacterId}
          unlockedCharacters={save.unlockedCharacters}
          onSwitchCharacter={(char) => handleSelectOrUnlockCharacter(char, false)}
          onResume={() => {
            soundEngine.playClick();
            engineRef.current?.setMode('playing');
            setScreen('playing');
          }}
          onRestart={() => startWorld(activeWorldId)}
          onSelectWorld={() => {
            soundEngine.stopMusic();
            engineRef.current?.enterShowcase('showcase');
            setScreen('worldSelect');
          }}
          onMainMenu={handleReturnMenu}
        />
      )}

      {(screen === 'victory' || screen === 'defeat') && (
        <ResultModal
          type={screen}
          characterName={activeCharacterName}
          worldName={currentWorld.name}
          isFinalWorld={!nextWorldObj}
          coins={lastResult.coins}
          stars={lastResult.stars}
          score={lastResult.score}
          onNextWorld={nextWorldObj ? () => startWorld(nextWorldObj.id) : undefined}
          onRestart={() => startWorld(activeWorldId)}
          onMainMenu={handleReturnMenu}
        />
      )}
    </div>
  );
}
