import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  Footprints,
  Gem,
  Heart,
  Lock,
  Plus,
  RefreshCw,
  Scissors,
  Shirt,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  Users,
  Wand2,
} from 'lucide-react';
import { SHOP_ITEMS } from '../data/customization';
import {
  CustomizationState,
  ItemVisualKind,
  SaveData,
  ShopCategory,
  ShopItem,
} from '../types/game';
import { CharacterPortrait } from './CharacterPortrait';

interface ShopModalProps {
  save: SaveData;
  onBuyOrEquip: (item: ShopItem) => void;
  onBack: () => void;
  onOpenCharacters?: () => void;
  onSetView: (view: 'front' | 'back') => void;
  onRotate: (delta: number) => void;
  onToggleAutoSpin: (auto: boolean) => void;
  onCelebrate: () => void;
  onRandomMix: () => void;
  onClaimGift?: () => void;
}

const CATEGORIES: {
  id: ShopCategory;
  label: string;
  icon: typeof Shirt;
}[] = [
  { id: 'vestidos', label: 'Vestidos', icon: Sparkles },
  { id: 'saias', label: 'Saias', icon: Tag },
  { id: 'blusas', label: 'Blusas', icon: Shirt },
  { id: 'shorts', label: 'Shorts', icon: Tag },
  { id: 'conjuntos', label: 'Conjuntos', icon: Heart },
  { id: 'sapatos', label: 'Sapatos', icon: Footprints },
  { id: 'penteados', label: 'Penteados', icon: Scissors },
  { id: 'lacos', label: 'Laços', icon: Crown },
  { id: 'mochilas', label: 'Mochilas', icon: ShoppingBag },
  { id: 'acessorios', label: 'Acessórios', icon: Gem },
];

function isItemEquipped(item: ShopItem, eq: CustomizationState): boolean {
  return Object.entries(item.apply).every(([k, v]) => {
    return eq[k as keyof CustomizationState] === v;
  });
}

function GoldCoinIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="#f59e0b" stroke="#fde047" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="7.5" fill="#fbbf24" />
      <polygon
        points="12,6.8 13.5,10 17,10.4 14.4,12.8 15.1,16.3 12,14.6 8.9,16.3 9.6,12.8 7,10.4 10.5,10"
        fill="#fef08a"
      />
    </svg>
  );
}

function GarmentIllustration({ item }: { item: ShopItem }) {
  const id = item.id;
  const p = item.previewColor;
  const a = item.accentColor ?? '#ffffff';
  const kind: ItemVisualKind = item.visualKind;
  const gradId = `g_${id}`;

  return (
    <div className="relative flex h-20 w-24 items-center justify-center sm:h-24 sm:w-28">
      <svg viewBox="0 0 96 96" className="h-full w-full drop-shadow-sm" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p} />
            <stop offset="100%" stopColor={a === '#ffffff' ? p : a} stopOpacity="0.92" />
          </linearGradient>
        </defs>

        {/* Princesa Rosa */}
        {id === 'set_princesa' || id === 'dress_princess_rose' ? (
          <>
            <path d="M36 16 L40 9 L48 13 L56 9 L60 16 Z" fill="#fde047" stroke="#ca8a04" strokeWidth="1.3" />
            <circle cx="48" cy="13" r="1.8" fill="#f43f8e" />
            <path
              d="M32 28 Q26 24 23 32 Q28 38 35 34 L34 45 L16 78 Q48 88 80 78 L62 45 L61 34 Q68 38 73 32 Q70 24 64 28 L57 22 L39 22 Z"
              fill="#f472b6"
              stroke="#db2777"
              strokeWidth="1.5"
            />
            <path d="M34 45 L62 45 L75 76 Q48 84 21 76 Z" fill="#fbcfe8" opacity="0.82" />
            <path d="M48 45 L40 40 Q38 45 40 50 Z" fill="#ec4899" />
            <path d="M48 45 L56 40 Q58 45 56 50 Z" fill="#ec4899" />
            <circle cx="48" cy="45" r="3" fill="#fde047" />
            <circle cx="38" cy="64" r="1.5" fill="#fff" />
            <circle cx="58" cy="62" r="1.5" fill="#fff" />
            <circle cx="48" cy="70" r="1.7" fill="#fde047" />
          </>
        ) : id === 'set_fada' || id === 'dress_fairy_lilac' ? (
          <>
            {/* Translucent Fairy Wings */}
            <path d="M38 34 Q10 10 12 36 Q16 52 38 46 Z" fill="#e9d5ff" stroke="#a855f7" strokeWidth="1.3" opacity="0.88" />
            <path d="M58 34 Q86 10 84 36 Q80 52 58 46 Z" fill="#e9d5ff" stroke="#a855f7" strokeWidth="1.3" opacity="0.88" />
            <path d="M39 44 Q18 48 22 64 Q30 68 41 52 Z" fill="#f5d0fe" stroke="#c084fc" strokeWidth="1.1" opacity="0.8" />
            <path d="M57 44 Q78 48 74 64 Q66 68 55 52 Z" fill="#f5d0fe" stroke="#c084fc" strokeWidth="1.1" opacity="0.8" />
            {/* Lilac Bodice & Petal Skirt */}
            <path
              d="M36 24 L60 24 L58 45 L76 76 L63 72 L55 81 L48 73 L41 81 L33 72 L20 76 L38 45 Z"
              fill="#a855f7"
              stroke="#7e22ce"
              strokeWidth="1.5"
            />
            <path d="M38 45 L58 45 L69 73 L55 78 L48 70 L41 78 L27 73 Z" fill="#d8b4fe" opacity="0.85" />
            <circle cx="48" cy="45" r="3.5" fill="#fde047" />
            <circle cx="34" cy="64" r="1.5" fill="#ffffff" />
            <circle cx="60" cy="60" r="1.5" fill="#ffffff" />
          </>
        ) : id === 'set_lira_estrela' || id === 'set_aventureira' || id === 'dress_pink_ribbon' ? (
          <>
            {/* Pink Jacket/Hoodie with White Star + Pink Pleated Skirt / Shorts */}
            <path
              d="M28 24 L38 18 L58 18 L68 24 L76 46 L65 50 L60 36 L60 50 L36 50 L36 36 L31 50 L20 46 Z"
              fill="#f43f8e"
              stroke="#be185d"
              strokeWidth="1.5"
            />
            <rect x="42" y="21" width="12" height="28" rx="3" fill="#fff1f2" opacity="0.92" />
            <polygon
              points="48,26 50.5,31.5 56.5,32 52,35.8 53.4,41.5 48,38.3 42.6,41.5 44,35.8 39.5,32 45.5,31.5"
              fill="#f43f8e"
            />
            <path d="M34 50 L62 50 L72 78 Q48 84 24 78 Z" fill="#fbcfe8" stroke="#db2777" strokeWidth="1.5" />
            <path d="M40 50 L35 79 M48 50 L48 80 M56 50 L61 79" stroke="#f472b6" strokeWidth="1.3" />
          </>
        ) : id === 'set_floral' || id === 'dress_floral_garden' ? (
          <>
            <path
              d="M34 24 Q26 22 25 32 L36 35 L35 45 L18 78 Q48 86 78 78 L61 45 L60 35 L71 32 Q70 22 62 24 L56 20 L40 20 Z"
              fill="#fff1f2"
              stroke="#db2777"
              strokeWidth="1.5"
            />
            <rect x="35" y="42" width="26" height="5" rx="2.5" fill="#f43f8e" />
            <circle cx="48" cy="44.5" r="4" fill="#fb7185" stroke="#be185d" strokeWidth="1" />
            <circle cx="34" cy="63" r="4" fill="#f472b6" />
            <circle cx="34" cy="63" r="1.5" fill="#fde047" />
            <circle cx="59" cy="60" r="4" fill="#fb7185" />
            <circle cx="59" cy="60" r="1.5" fill="#fde047" />
            <circle cx="47" cy="72" r="3.8" fill="#34d399" />
            <circle cx="47" cy="72" r="1.4" fill="#fde047" />
          </>
        ) : id === 'set_unicornio' || id === 'dress_unicorn_dream' ? (
          <>
            <path
              d="M27 25 L38 19 L58 19 L69 25 L75 43 L64 46 L60 35 L60 46 L76 77 Q48 85 20 77 L36 46 L36 35 L32 46 L21 43 Z"
              fill="#c4b5fd"
              stroke="#9333ea"
              strokeWidth="1.5"
            />
            <path d="M36 46 L60 46 L73 75 Q48 82 23 75 Z" fill="url(#unicornGrad)" />
            <defs>
              <linearGradient id="unicornGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#f9a8d4" />
                <stop offset="50%" stopColor="#fde68a" />
                <stop offset="100%" stopColor="#a5f3fc" />
              </linearGradient>
            </defs>
            <polygon points="48,24 51,31 58,31 52.5,35 54.5,41 48,37.5 41.5,41 43.5,35 38,31 45,31" fill="#fde047" />
          </>
        ) : id === 'set_inverno' || id === 'dress_winter_snow' ? (
          <>
            <path
              d="M28 24 L38 18 L58 18 L68 24 L76 52 L65 55 L61 38 L61 60 L35 60 L35 38 L31 55 L20 52 Z"
              fill={p}
              stroke="#be185d"
              strokeWidth="1.5"
            />
            <path d="M36 18 Q48 25 60 18 Q58 28 48 28 Q38 28 36 18 Z" fill="#ffffff" />
            <rect x="33" y="57" width="30" height="6" rx="3" fill="#ffffff" />
            <path d="M34 62 L62 62 L69 80 Q48 85 27 80 Z" fill="#fbcfe8" stroke="#db2777" strokeWidth="1.3" />
            <circle cx="53" cy="36" r="3" fill="#ffffff" />
          </>
        ) : id === 'set_estrelas' || id === 'dress_star_cosmos' ? (
          <>
            <path
              d="M34 22 L41 18 L55 18 L62 22 L70 32 L61 36 L58 45 L77 77 Q48 86 19 77 L38 45 L35 36 L26 32 Z"
              fill="#312e81"
              stroke="#1e1b4b"
              strokeWidth="1.5"
            />
            <rect x="36" y="42" width="24" height="5" rx="2" fill="#fde047" />
            <polygon points="56,42 58,46 62,46 59,49 60,53 56,51 52,53 53,49 50,46 54,46" fill="#fde047" />
            <circle cx="40" cy="60" r="2" fill="#fde047" />
            <circle cx="53" cy="68" r="2.2" fill="#fde047" />
            <circle cx="34" cy="71" r="1.5" fill="#ffffff" />
            <circle cx="62" cy="61" r="1.5" fill="#ffffff" />
          </>
        ) : id === 'set_casual' ? (
          <>
            <path
              d="M27 22 L38 17 L58 17 L69 22 L75 43 L65 46 L60 34 L60 49 L36 49 L36 34 L31 46 L21 43 Z"
              fill="#ffffff"
              stroke="#cbd5e1"
              strokeWidth="1.5"
            />
            <path
              d="M48 39 C43 35 40 31 43 27 C45 25 48 27 48 29 C48 27 51 25 53 27 C56 31 53 35 48 39 Z"
              fill="#f43f8e"
            />
            <path
              d="M35 49 L61 49 L66 78 L51 78 L48 63 L45 78 L30 78 Z"
              fill="#2563eb"
              stroke="#1e3a8a"
              strokeWidth="1.5"
            />
            <rect x="35" y="49" width="26" height="4" fill="#93c5fd" />
          </>
        ) : kind === 'dress' || kind === 'set' ? (
          <>
            <path
              d="M33 22 L40 16 L56 16 L63 22 L59 44 L76 77 Q48 85 20 77 L37 44 Z"
              fill={`url(#${gradId})`}
              stroke="#db2777"
              strokeWidth="1.5"
            />
            <circle cx="48" cy="31" r="4" fill={a} />
          </>
        ) : kind === 'skirt' ? (
          <>
            <rect x="31" y="24" width="34" height="8" rx="3" fill={p} stroke="#c084fc" strokeWidth="1.3" />
            <path d="M31 32 L65 32 L78 72 Q48 80 18 72 Z" fill={p} stroke="#db2777" strokeWidth="1.5" />
            <path d="M22 66 Q48 73 74 66" fill="none" stroke={a} strokeWidth="4" strokeLinecap="round" />
            <path d="M40 32 L36 72 M48 32 L48 74 M56 32 L60 72" stroke="#f472b6" strokeWidth="1.2" opacity="0.6" />
          </>
        ) : kind === 'top' ? (
          <>
            <path
              d="M23 28 L35 18 L61 18 L73 28 L68 46 L59 42 L59 74 L37 74 L37 42 L28 46 Z"
              fill={p}
              stroke="#db2777"
              strokeWidth="1.5"
            />
            <polygon points="48,34 51,41 58,41 52.5,45 54.5,52 48,48 41.5,52 43.5,45 38,41 45,41" fill={a} />
          </>
        ) : kind === 'shorts' ? (
          <>
            <path
              d="M28 24 L68 24 L74 72 L53 72 L48 52 L43 72 L22 72 Z"
              fill={p}
              stroke="#1e3a8a"
              strokeWidth="1.5"
            />
            <rect x="28" y="24" width="40" height="6" rx="2" fill={a} />
            <rect x="44" y="24" width="8" height="6" rx="1.5" fill="#fde047" />
          </>
        ) : kind === 'shoes' ? (
          <>
            <path
              d="M20 56 L32 30 L47 30 L52 49 L76 54 Q79 68 70 70 L20 70 Z"
              fill={p}
              stroke="#db2777"
              strokeWidth="1.5"
            />
            <rect x="19" y="65" width="58" height="7" rx="3.5" fill={a} />
            <polygon points="38,46 40,50 44,50 41,53 42,57 38,54.5 34,57 35,53 32,50 36,50" fill="#fde047" />
          </>
        ) : kind === 'hair' ? (
          <>
            <path
              d="M23 48 Q22 16 48 16 Q74 16 73 48 Q77 73 65 78 Q55 62 48 62 Q41 62 31 78 Q19 73 23 48 Z"
              fill={p}
              stroke="#451a03"
              strokeWidth="1.6"
            />
            <path d="M32 32 Q40 24 48 30 Q56 24 64 32" fill="none" stroke="#92400e" strokeWidth="2.5" strokeLinecap="round" />
          </>
        ) : kind === 'bow' ? (
          <>
            <path d="M48 48 L20 28 Q14 48 20 68 Z" fill={p} stroke="#be185d" strokeWidth="1.6" />
            <path d="M48 48 L76 28 Q82 48 76 68 Z" fill={p} stroke="#be185d" strokeWidth="1.6" />
            <circle cx="48" cy="48" r="8" fill={a === '#ffffff' ? p : a} stroke="#be185d" strokeWidth="1.4" />
          </>
        ) : kind === 'backpack' ? (
          <>
            <rect x="26" y="22" width="44" height="52" rx="14" fill={p} stroke="#be185d" strokeWidth="1.6" />
            <rect x="33" y="46" width="30" height="20" rx="6" fill={a} opacity="0.88" />
            <polygon points="48,28 50.5,33.5 56.5,34 52,37.8 53.4,43.5 48,40.3 42.6,43.5 44,37.8 39.5,34 45.5,33.5" fill={a} />
          </>
        ) : (
          <>
            <path d="M24 62 L30 30 L42 44 L48 24 L54 44 L66 30 L72 62 Z" fill={p} stroke="#ca8a04" strokeWidth="1.6" />
            <circle cx="48" cy="50" r="6" fill={a} />
          </>
        )}
      </svg>
    </div>
  );
}

export function ShopModal({
  save,
  onBuyOrEquip,
  onBack,
  onOpenCharacters,
  onSetView,
  onRotate,
  onToggleAutoSpin,
  onCelebrate,
  onRandomMix,
  onClaimGift,
}: ShopModalProps) {
  const [activeCat, setActiveCat] = useState<ShopCategory>('conjuntos');
  const [autoSpin, setAutoSpin] = useState(false);
  const [infoNote, setInfoNote] = useState<string | null>(null);

  const filtered = useMemo(
    () => SHOP_ITEMS.filter((i) => i.category === activeCat),
    [activeCat]
  );

  const totalStarsEarned = useMemo(
    () => Object.values(save.worlds).reduce((acc, w) => acc + (w.bestStars || 0), 0),
    [save.worlds]
  );

  const showTempNote = (msg: string) => {
    setInfoNote(msg);
    window.setTimeout(() => {
      setInfoNote((cur) => (cur === msg ? null : cur));
    }, 3200);
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4 lg:p-5">
      {/* Top Bar: Voltar + Trocar Personagem (left) + Moedas & Estrelas (right) */}
      <div className="pointer-events-none flex items-center justify-between gap-3">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="flex h-11 items-center gap-2.5 rounded-full border-2 border-pink-200 bg-gradient-to-b from-pink-400 to-rose-600 pl-2 pr-5 font-display text-base font-bold text-white shadow-lg transition-transform hover:scale-105 active:scale-95 whitespace-nowrap shrink-0"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-rose-600 shadow">
              <ArrowLeft className="h-4 w-4 stroke-[3]" />
            </span>
            <span>Voltar</span>
          </button>

          {onOpenCharacters && (
            <button
              type="button"
              onClick={onOpenCharacters}
              className="flex h-11 items-center gap-2 rounded-full border-2 border-purple-200 bg-gradient-to-b from-violet-500 to-purple-700 pl-1.5 pr-4 font-display text-sm font-bold text-white shadow-lg transition-transform hover:scale-105 active:scale-95 whitespace-nowrap shrink-0"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/95 shadow">
                <CharacterPortrait characterId={save.activeCharacterId} className="h-6 w-6" />
              </span>
              <Users className="h-4 w-4 hidden sm:inline" />
              <span>Personagem</span>
            </button>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-2.5">
          {/* Coins Pill */}
          <div className="flex h-10 items-center gap-2 rounded-full border-2 border-amber-300 bg-gradient-to-b from-purple-700 to-indigo-900 pl-2 pr-1.5 text-sm font-bold text-white shadow-lg">
            <GoldCoinIcon className="h-6 w-6 shrink-0" />
            <span className="px-1 font-display text-base font-bold tabular-nums">
              {save.totalCoins}
            </span>
            <button
              type="button"
              onClick={() => {
                if (onClaimGift) {
                  onClaimGift();
                  showTempNote('Presente da Boutique: +50 moedas mágicas!');
                } else {
                  showTempNote('Colete moedas nas fases para comprar novos looks!');
                }
              }}
              aria-label="Ganhar mais moedas"
              title="Bônus de moedas da Boutique"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-pink-200 bg-gradient-to-b from-pink-400 to-rose-500 text-white shadow transition-transform hover:scale-110 active:scale-95"
            >
              <Plus className="h-4 w-4 stroke-[3]" />
            </button>
          </div>

          {/* Stars Pill */}
          <div className="hidden sm:flex h-10 items-center gap-2 rounded-full border-2 border-pink-300 bg-gradient-to-b from-purple-700 to-indigo-900 pl-2 pr-1.5 text-sm font-bold text-white shadow-lg">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-pink-500 shadow">
              <Star className="h-4 w-4 fill-white text-white" />
            </span>
            <span className="px-1 font-display text-base font-bold tabular-nums">
              {totalStarsEarned}
            </span>
            <button
              type="button"
              onClick={() =>
                showTempNote(`Você conquistou ${totalStarsEarned} de 15 estrelas nos mundos!`)
              }
              aria-label="Ver progresso de estrelas"
              title="Estrelas conquistadas nos mundos"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-pink-200 bg-gradient-to-b from-pink-400 to-rose-500 text-white shadow transition-transform hover:scale-110 active:scale-95"
            >
              <Plus className="h-4 w-4 stroke-[3]" />
            </button>
          </div>
        </div>
      </div>

      {infoNote && (
        <div className="pointer-events-none absolute left-1/2 top-16 z-30 -translate-x-1/2 rounded-full border-2 border-amber-300 bg-purple-900 px-4 py-1.5 font-display text-xs font-bold text-white shadow-xl">
          {infoNote}
        </div>
      )}

      {/* Main Boutique Layout: Left Category Stack | Center-Left 3D Lira | Right Pink Shop Board */}
      <div className="pointer-events-none mt-2 flex min-h-0 flex-1 flex-col gap-3 md:flex-row md:items-stretch md:justify-between">
        {/* Left: Vertical Glossy Category Pills + Center-Left Pedestal Rotate Controls */}
        <div className="pointer-events-none flex min-h-0 flex-1 flex-col justify-between md:flex-row md:items-stretch">
          {/* Vertical Category Rail */}
          <nav
            aria-label="Categorias da loja"
            className="custom-scroll pointer-events-auto flex shrink-0 gap-1.5 overflow-x-auto pb-1 md:w-44 md:flex-col md:justify-center md:overflow-x-visible md:overflow-y-auto md:pb-0"
          >
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const active = activeCat === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCat(cat.id)}
                  className={`flex h-9 shrink-0 items-center gap-2 rounded-full border-2 px-1.5 pr-3.5 font-display text-xs font-bold text-white shadow-md transition-all whitespace-nowrap sm:h-10 sm:text-sm ${
                    active
                      ? 'border-white bg-gradient-to-r from-pink-500 via-rose-500 to-pink-400 scale-[1.03] shadow-pink-500/40'
                      : 'border-purple-300/70 bg-gradient-to-r from-purple-700 to-violet-600 hover:border-pink-200 hover:from-purple-600 hover:to-pink-600'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full shadow-inner sm:h-7 sm:w-7 ${
                      active ? 'bg-white text-rose-500' : 'bg-white text-purple-700'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </span>
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Bottom Pedestal Rotate Arrows (<  >) + Quick Fitting Room Controls */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 self-center pb-1 md:flex-1 md:self-end md:pb-3">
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

        {/* Right Glossy Pink "Loja" Board */}
        <aside className="pointer-events-auto relative mt-3 flex max-h-[52vh] w-full flex-col rounded-[28px] border-[3px] border-pink-200 bg-gradient-to-b from-pink-400 via-pink-500 to-rose-500 p-2.5 pt-7 shadow-2xl md:mt-2 md:max-h-full md:w-[54%] md:max-w-[740px] md:p-3.5 md:pt-8">
          {/* Overlapping Gold-Rimmed "Loja" Header Ribbon with Crown & Pink Bow */}
          <div className="absolute -top-6 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border-[3px] border-amber-300 bg-gradient-to-b from-pink-400 via-rose-500 to-pink-600 px-8 py-1.5 shadow-xl">
            {/* Crown SVG on left */}
            <svg viewBox="0 0 36 28" className="-ml-10 -mt-3 h-9 w-11 -rotate-12 drop-shadow" aria-hidden="true">
              <path
                d="M4 23 L2 8 L11 14 L18 4 L25 14 L34 8 L32 23 Z"
                fill="#fde047"
                stroke="#b45309"
                strokeWidth="1.8"
              />
              <circle cx="2" cy="7" r="2.2" fill="#fde047" />
              <circle cx="18" cy="3.5" r="2.5" fill="#fde047" />
              <circle cx="34" cy="7" r="2.2" fill="#fde047" />
              <circle cx="18" cy="17" r="2.3" fill="#f43f8e" />
            </svg>
            <Star className="h-5 w-5 fill-amber-300 text-amber-400 drop-shadow" />
            <h1 className="px-1 font-display text-2xl font-bold tracking-wide text-white drop-shadow sm:text-3xl">
              Loja
            </h1>
            <Star className="h-5 w-5 fill-amber-300 text-amber-400 drop-shadow" />
            {/* Glossy Pink Bow SVG on right */}
            <svg viewBox="0 0 36 28" className="-mr-10 mt-1 h-8 w-10 rotate-12 drop-shadow" aria-hidden="true">
              <path d="M18 14 L4 5 Q1 14 4 23 Z" fill="#ec4899" stroke="#9d174d" strokeWidth="1.5" />
              <path d="M18 14 L32 5 Q35 14 32 23 Z" fill="#ec4899" stroke="#9d174d" strokeWidth="1.5" />
              <circle cx="18" cy="14" r="4.2" fill="#f472b6" stroke="#9d174d" strokeWidth="1.3" />
            </svg>
          </div>

          {/* Inner Soft Rose Card Tray (4x2 Grid on Desktop) */}
          <div className="custom-scroll grid flex-1 grid-cols-2 gap-2.5 overflow-y-auto rounded-[20px] border-2 border-pink-300/70 bg-pink-200/75 p-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {filtered.map((item) => {
              const unlocked = save.unlockedItems.includes(item.id);
              const equipped = unlocked && isItemEquipped(item, save.equipped);
              const canAfford = save.totalCoins >= item.price;

              return (
                <div
                  key={item.id}
                  className={`flex flex-col items-center justify-between rounded-2xl border-2 bg-white px-2 py-2 text-center shadow-md transition-transform hover:-translate-y-0.5 ${
                    equipped ? 'border-emerald-400 ring-2 ring-emerald-200' : 'border-pink-100'
                  }`}
                >
                  <div className="w-full">
                    <h2 className="truncate font-display text-xs font-bold text-purple-950 sm:text-sm">
                      {item.name}
                    </h2>
                  </div>

                  <GarmentIllustration item={item} />

                  <div className="flex w-full flex-col items-center gap-1.5">
                    {/* Price / Lock Line */}
                    <div className="flex items-center justify-center gap-1 text-xs font-bold">
                      {equipped ? (
                        <span className="text-[11px] font-semibold text-emerald-600">
                          Desbloqueado
                        </span>
                      ) : unlocked ? (
                        <span className="text-[11px] font-semibold text-purple-600">
                          Desbloqueado
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 font-display text-sm font-bold text-purple-950 tabular-nums">
                          <GoldCoinIcon className="h-4 w-4" />
                          <span>{item.price}</span>
                        </span>
                      )}
                    </div>

                    {/* Comprar / Equipar / Equipado Glossy Pill */}
                    <button
                      type="button"
                      disabled={!unlocked && !canAfford}
                      onClick={() => onBuyOrEquip(item)}
                      className={`flex h-8 w-full items-center justify-center gap-1 rounded-full border font-display text-xs font-bold shadow-sm transition-all whitespace-nowrap ${
                        equipped
                          ? 'border-emerald-600 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white'
                          : unlocked
                          ? 'border-purple-600 bg-gradient-to-b from-purple-500 to-violet-700 text-white hover:brightness-110 active:scale-95'
                          : canAfford
                          ? 'border-rose-600 bg-gradient-to-b from-pink-400 to-rose-600 text-white hover:brightness-110 active:scale-95'
                          : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                      }`}
                    >
                      {equipped ? (
                        <>
                          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white text-emerald-600">
                            <Check className="h-3 w-3 stroke-[3]" />
                          </span>
                          <span>Equipado</span>
                        </>
                      ) : unlocked ? (
                        <span>Equipar</span>
                      ) : (
                        <>
                          {!canAfford && <Lock className="h-3 w-3" />}
                          <span>Comprar</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Magic Banner: "Crie seu próprio look mágico!" */}
          <button
            type="button"
            onClick={onRandomMix}
            className="mt-2 flex items-center justify-center gap-3 rounded-[18px] border-2 border-purple-200 bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-500 px-4 py-2 text-white shadow-inner transition-transform hover:brightness-105 active:scale-[0.99]"
          >
            <Sparkles className="hidden sm:block h-5 w-5 text-amber-200" />
            <Wand2 className="h-5 w-5 text-amber-300" />
            <span className="font-display text-sm font-bold tracking-wide drop-shadow sm:text-base">
              Crie seu próprio look mágico!
            </span>
            <Heart className="h-5 w-5 fill-pink-300 text-pink-100" />
          </button>
        </aside>
      </div>
    </div>
  );
}
