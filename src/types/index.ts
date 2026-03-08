// Core types

export interface Vector2 {
  x: number;
  y: number;
}

export interface Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface EntityState {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  velocityX: number;
  velocityY: number;
}

export type PlayerId = 'player1' | 'player2';

export interface PlayerState extends EntityState {
  isGrounded: boolean;
  isFacingRight: boolean;
  animationState: PlayerAnimationState;
  animationFrame: number;
}

export interface VersusPlayerState {
  id: PlayerId;
  player: PlayerState;
  score: number;
  snowballs: number;
  frozenTimer: number;
  distanceFromStart: number;
}

export type PlayerAnimationState = 'idle' | 'walking' | 'jumping' | 'falling';

export interface CoinState {
  id: string;
  x: number;
  y: number;
  collected: boolean;
  points: number;
}

export interface PlatformData {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GoalData {
  x: number;
  y: number;
}

export interface LevelData {
  id: string;
  name: string;
  width: number;
  height: number;
  playerStart: Vector2;
  platforms: PlatformData[];
  coins: Vector2[];
  seals: Vector2[];
  grapplingHooks: Vector2[];
  goal: GoalData;
}

export interface GameState {
  player: PlayerState;
  coins: CoinState[];
  score: number;
  isComplete: boolean;
  levelId: string;
}

export interface VersusGameState {
  players: VersusPlayerState[];
  coins: CoinState[];
  roundTimeRemaining: number;
  isPaused: boolean;
  levelId: string;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  jumpJustPressed: boolean;
  dash: boolean;
  buySnowball: boolean;
  throwSnowball: boolean;
}

export interface SpriteFrame {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Animation {
  frames: SpriteFrame[];
  frameDuration: number; // milliseconds per frame
  loop: boolean;
}

export const PHYSICS = {
  GRAVITY: 0.6,
  TERMINAL_VELOCITY: 15,
  PLAYER_SPEED: 5,
  PLAYER_JUMP_FORCE: -14,
  COYOTE_TIME: 100, // milliseconds
  JUMP_BUFFER_TIME: 100, // milliseconds
} as const;

export type CollisionSide = 'top' | 'bottom' | 'left' | 'right' | 'none';
