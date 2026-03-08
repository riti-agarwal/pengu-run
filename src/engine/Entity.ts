import type { EntityState, Rectangle, Vector2 } from '@/types';
import type { Camera } from '@/game/Camera';

/**
 * Base class for all game entities with position, velocity, and bounds.
 */
export abstract class Entity {
  protected id: string;
  protected x: number;
  protected y: number;
  protected width: number;
  protected height: number;
  protected velocityX: number = 0;
  protected velocityY: number = 0;

  constructor(id: string, x: number, y: number, width: number, height: number) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }

  abstract update(deltaTime: number): void;
  abstract render(ctx: CanvasRenderingContext2D, camera: Camera): void;

  getBounds(): Rectangle {
    return { x: this.x, y: this.y, width: this.width, height: this.height };
  }

  getCenter(): Vector2 {
    return { x: this.x + this.width / 2, y: this.y + this.height / 2 };
  }

  getPosition(): Vector2 {
    return { x: this.x, y: this.y };
  }

  setPosition(x: number, y: number): void {
    this.x = x;
    this.y = y;
  }

  getVelocity(): Vector2 {
    return { x: this.velocityX, y: this.velocityY };
  }

  setVelocity(x: number, y: number): void {
    this.velocityX = x;
    this.velocityY = y;
  }

  getId(): string {
    return this.id;
  }

  getState(): EntityState {
    return {
      id: this.id,
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
      velocityX: this.velocityX,
      velocityY: this.velocityY,
    };
  }

  setState(state: Partial<EntityState>): void {
    if (state.x !== undefined) this.x = state.x;
    if (state.y !== undefined) this.y = state.y;
    if (state.velocityX !== undefined) this.velocityX = state.velocityX;
    if (state.velocityY !== undefined) this.velocityY = state.velocityY;
  }
}
