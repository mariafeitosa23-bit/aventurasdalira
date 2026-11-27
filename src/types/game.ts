export type WorldId = 'flowers' | 'volcano' | 'ice' | 'enchanted' | 'castle';

export type CharacterId = 'lira' | 'leo' | 'luna' | 'mimi' | 'theo' | 'flora';

export type GameScreen =
  | 'splash'
  | 'menu'
  | 'worldSelect'
  | 'characterSelect'
  | 'shop'
  | 'playing'
  | 'paused'
  | 'victory'
  | 'defeat';

export type HairStyle =
  | 'longWaves'
  | 'twintails'
  | 'royalBraid'
  | 'fairyUpdo'
  | 'spaceBuns'
  | 'curlyBob'
  | 'boySpiky'
  | 'princeSwept';

export type TopStyle =
  | 'hoodieStar'
  | 'blousePuff'
  | 'bodicePrincess'
  | 'bodiceFairy'
  | 'jacketWinter'
  | 'casualTee'
  | 'unicornSweater'
  | 'boyJacket'
  | 'princeTunic';

export type BottomStyle =
  | 'pleatedSkirt'
  | 'princessGown'
  | 'fairyTutu'
  | 'floralSkirt'
  | 'starGown'
  | 'unicornSkirt'
  | 'shortsAdventure'
  | 'jeansCasual'
  | 'winterSkirt'
  | 'boyShorts';

export type ShoeStyle =
  | 'starSneakers'
  | 'princessHeels'
  | 'adventureBoots'
  | 'fairySlippers'
  | 'winterBoots';

export type BowStyle =
  | 'none'
  | 'bigPinkBow'
  | 'lilacRibbon'
  | 'goldTwinBows'
  | 'floralBow'
  | 'unicornBow';

export type BackpackStyle =
  | 'none'
  | 'starBackpack'
  | 'fairyWings'
  | 'unicornPack'
  | 'starCape'
  | 'adventureSatchel';

export type AccessoryStyle =
  | 'none'
  | 'princessCrown'
  | 'winterBeanie'
  | 'winterScarf'
  | 'floralWreath'
  | 'starHalo'
  | 'unicornHorn'
  | 'magicWand'
  | 'explorerCap'
  | 'catEars';

export interface CustomizationState {
  characterId?: CharacterId;
  skinColor?: string;
  eyeColor?: string;
  tailKind?: 'none' | 'cat';
  hairStyle: HairStyle;
  hairColor: string;
  topStyle: TopStyle;
  topColor: string;
  topAccentColor: string;
  bottomStyle: BottomStyle;
  bottomColor: string;
  bottomAccentColor: string;
  shoeStyle: ShoeStyle;
  shoeColor: string;
  bowStyle: BowStyle;
  bowColor: string;
  backpackStyle: BackpackStyle;
  backpackColor: string;
  accessoryStyle: AccessoryStyle;
  accessoryColor: string;
}

export interface CharacterDef {
  id: CharacterId;
  name: string;
  title: string;
  description: string;
  price: number;
  badgeColor: string;
  accentColor: string;
  outfit: CustomizationState;
}

export type ShopCategory =
  | 'conjuntos'
  | 'vestidos'
  | 'saias'
  | 'blusas'
  | 'shorts'
  | 'sapatos'
  | 'penteados'
  | 'lacos'
  | 'mochilas'
  | 'acessorios';

export type ItemVisualKind =
  | 'set'
  | 'dress'
  | 'skirt'
  | 'top'
  | 'shorts'
  | 'shoes'
  | 'hair'
  | 'bow'
  | 'backpack'
  | 'accessory';

export interface ShopItem {
  id: string;
  name: string;
  description: string;
  category: ShopCategory;
  visualKind: ItemVisualKind;
  price: number;
  previewColor: string;
  accentColor?: string;
  badge?: string;
  apply: Partial<CustomizationState>;
}

export type PowerUpType =
  | 'invincible'
  | 'superJump'
  | 'speed'
  | 'shield'
  | 'float'
  | 'starForm';

export interface ActivePowerUp {
  type: PowerUpType;
  label: string;
  remaining: number;
  duration: number;
  color: string;
}

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  kind: 'solid' | 'moving' | 'bouncy' | 'ice' | 'bridge' | 'secret' | 'arena';
  moveAxis?: 'x' | 'y' | 'z';
  moveRange?: number;
  moveSpeed?: number;
  color?: number;
}

export interface CoinDef {
  x: number;
  y: number;
  z: number;
  value?: number;
}

export interface StarDef {
  id: string;
  x: number;
  y: number;
  z: number;
  secret?: boolean;
}

export interface MysteryBoxDef {
  id: string;
  x: number;
  y: number;
  z: number;
  reward: 'coins' | PowerUpType;
}

export interface ChestDef {
  id: string;
  x: number;
  y: number;
  z: number;
  coins: number;
  hasStar?: boolean;
  secretHint?: string;
}

export interface CheckpointDef {
  id: string;
  x: number;
  y: number;
  z: number;
}

export type EnemyKind = 'walker' | 'flyer' | 'guardian' | 'mushroom' | 'slime';

export interface EnemyDef {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  z: number;
  patrolAxis: 'x' | 'z';
  patrolRange: number;
  speed: number;
  hp: number;
  color: number;
  accentColor: number;
}

export interface BossDef {
  name: string;
  title: string;
  x: number;
  y: number;
  z: number;
  hp: number;
  color: number;
  accentColor: number;
  kind: 'mushroomKing' | 'magmaDragon' | 'snowGolem' | 'enchantedFlora' | 'shadowWizard';
}

export interface PropDef {
  kind:
    | 'tree'
    | 'giantFlower'
    | 'mushroom'
    | 'volcanoRock'
    | 'pineSnow'
    | 'crystal'
    | 'glowLotus'
    | 'castleTower'
    | 'arch'
    | 'lantern'
    | 'waterfall'
    | 'floatingIsland'
    | 'pinkCastle'
    | 'bush';
  x: number;
  y: number;
  z: number;
  scale?: number;
  color?: number;
  rotY?: number;
}

export interface WorldConfig {
  id: WorldId;
  order: number;
  name: string;
  subtitle: string;
  description: string;
  badgeColor: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  fogDensity: number;
  sunColor: string;
  hemiSky: string;
  hemiGround: string;
  hazardY: number;
  hazardType: 'water' | 'lava' | 'iceWater' | 'mist' | 'void';
  groundColor: string;
  platformColor: string;
  accentColor: string;
  spawn: { x: number; y: number; z: number };
  goal: { x: number; y: number; z: number };
  platforms: PlatformDef[];
  coins: CoinDef[];
  stars: StarDef[];
  mysteryBoxes: MysteryBoxDef[];
  chests: ChestDef[];
  checkpoints: CheckpointDef[];
  enemies: EnemyDef[];
  boss: BossDef;
  props: PropDef[];
}

export interface HUDState {
  lives: number;
  maxLives: number;
  coins: number;
  levelCoins: number;
  starsCollected: number;
  totalStars: number;
  score: number;
  activePowerUps: ActivePowerUp[];
  hasShield: boolean;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossActive: boolean;
  bossDefeated: boolean;
  checkpointReached: boolean;
  toastMessage: string | null;
}

export interface WorldProgress {
  unlocked: boolean;
  completed: boolean;
  bestStars: number;
  bestScore: number;
}

export interface SaveData {
  totalCoins: number;
  totalScore: number;
  unlockedItems: string[];
  equipped: CustomizationState;
  activeCharacterId: CharacterId;
  unlockedCharacters: CharacterId[];
  characterOutfits: Partial<Record<CharacterId, CustomizationState>>;
  worlds: Record<WorldId, WorldProgress>;
  unlockAllWorlds: boolean;
}
