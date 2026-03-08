import type { LevelData, Rectangle, CoinState, PlayerId } from '@/types';
import { Platform } from './Platform';
import { Fish } from './Fish';
import { Rock } from './Rock';
import { Seal } from './Seal';
import { GrapplingHook } from './GrapplingHook';
import { Goal } from './Goal';
import type { Camera } from './Camera';
import type { Renderer } from '@/engine/Renderer';
import type { SpriteSheet } from '@/engine/SpriteSheet';

/**
 * Level manager that handles loading and managing level entities.
 */
export class Level {
  private data: LevelData;
  private platforms: Platform[] = [];
  private fish: Fish[] = [];
  private rocks: Rock[] = [];
  private seals: Seal[] = [];
  private grapplingHooks: GrapplingHook[] = [];
  private goal: Goal | null = null;
  private renderer: Renderer;
  private spriteSheet: SpriteSheet | null;

  constructor(
    data: LevelData,
    renderer: Renderer,
    spriteSheet: SpriteSheet | null = null
  ) {
    this.data = data;
    this.renderer = renderer;
    this.spriteSheet = spriteSheet;
    this.loadLevel();
  }

  private loadLevel(): void {
    this.platforms = this.data.platforms.map((platformData, index) => 
      new Platform(`platform_${index}`, platformData, this.renderer, this.spriteSheet)
    );
    
    // First 4 collectibles are fish (hard to reach), rest are rocks (easier)
    const fishPositions = this.data.coins.slice(0, 4);
    const rockPositions = this.data.coins.slice(4);
    
    this.fish = fishPositions.map((fishPos, index) =>
      new Fish(`fish_${index}`, fishPos, this.renderer, this.spriteSheet)
    );
    this.rocks = rockPositions.map((rockPos, index) =>
      new Rock(`rock_${index}`, rockPos, this.renderer, this.spriteSheet)
    );
    
    // Load seals
    this.seals = (this.data.seals || []).map((sealPos, index) =>
      new Seal(`seal_${index}`, sealPos, this.renderer, this.spriteSheet)
    );
    
    // Load grappling hooks
    this.grapplingHooks = (this.data.grapplingHooks || []).map((hookPos, index) =>
      new GrapplingHook(`hook_${index}`, hookPos, this.renderer, this.spriteSheet)
    );
    
    this.goal = new Goal('goal', this.data.goal, this.renderer, this.spriteSheet);
  }

  update(deltaTime: number): void {
    for (const platform of this.platforms) platform.update(deltaTime);
    for (const fish of this.fish) fish.update(deltaTime);
    for (const rock of this.rocks) rock.update(deltaTime);
    for (const seal of this.seals) seal.update(deltaTime);
    for (const hook of this.grapplingHooks) hook.update(deltaTime);
    if (this.goal) this.goal.update(deltaTime);
  }

  render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    for (const platform of this.platforms) platform.render(ctx, camera);
    for (const fish of this.fish) fish.render(ctx, camera);
    for (const rock of this.rocks) rock.render(ctx, camera);
    for (const seal of this.seals) seal.render(ctx, camera);
    for (const hook of this.grapplingHooks) hook.render(ctx, camera);
    if (this.goal) this.goal.render(ctx, camera);
  }

  renderForPlayer(ctx: CanvasRenderingContext2D, camera: Camera, playerId: PlayerId): void {
    for (const platform of this.platforms) platform.render(ctx, camera);
    for (const fish of this.fish) fish.renderForPlayer(ctx, camera, playerId);
    for (const rock of this.rocks) rock.renderForPlayer(ctx, camera, playerId);
    for (const seal of this.seals) seal.render(ctx, camera);
    for (const hook of this.grapplingHooks) hook.renderForPlayer(ctx, camera, playerId);
    if (this.goal) this.goal.render(ctx, camera);
  }

  getPlatformBounds(): Rectangle[] {
    return this.platforms.map(p => p.getBounds());
  }

  getFish(): Fish[] {
    return this.fish;
  }

  getRocks(): Rock[] {
    return this.rocks;
  }

  getSeals(): Seal[] {
    return this.seals;
  }

  getGrapplingHooks(): GrapplingHook[] {
    return this.grapplingHooks;
  }

  getUncollectedFishCount(): number {
    return this.fish.filter(f => !f.isCollected()).length;
  }

  getUncollectedFishCountForPlayer(playerId: PlayerId): number {
    return this.fish.filter(f => !f.isCollected(playerId)).length;
  }

  getTotalFishCount(): number {
    return this.fish.length;
  }

  getUncollectedRockCount(): number {
    return this.rocks.filter(r => !r.isCollected()).length;
  }

  getUncollectedRockCountForPlayer(playerId: PlayerId): number {
    return this.rocks.filter(r => !r.isCollected(playerId)).length;
  }

  getTotalRockCount(): number {
    return this.rocks.length;
  }

  getGoal(): Goal | null {
    return this.goal;
  }

  getSize(): { width: number; height: number } {
    return { width: this.data.width, height: this.data.height };
  }

  getPlayerStart(): { x: number; y: number } {
    return { ...this.data.playerStart };
  }

  getData(): LevelData {
    return this.data;
  }

  getCoinStates(): CoinState[] {
    const fishStates = this.fish.map(f => ({ 
      id: f.getId(), 
      x: f.getPosition().x, 
      y: f.getPosition().y, 
      collected: f.isCollected(),
      points: f.getPoints()
    }));
    const rockStates = this.rocks.map(r => ({ 
      id: r.getId(), 
      x: r.getPosition().x, 
      y: r.getPosition().y, 
      collected: r.isCollected(),
      points: r.getPoints()
    }));
    return [...fishStates, ...rockStates];
  }

  setCoinStates(states: CoinState[]): void {
    for (const state of states) {
      const fish = this.fish.find(f => f.getId() === state.id);
      if (fish) {
        if (state.collected !== undefined) fish.collect();
      }
      const rock = this.rocks.find(r => r.getId() === state.id);
      if (rock) {
        if (state.collected !== undefined) rock.collect();
      }
    }
  }

  reset(): void {
    for (const fish of this.fish) {
      fish.reset();
    }
    for (const rock of this.rocks) {
      rock.reset();
    }
    for (const seal of this.seals) {
      seal.reset();
    }
    for (const hook of this.grapplingHooks) {
      hook.reset();
    }
  }
}
