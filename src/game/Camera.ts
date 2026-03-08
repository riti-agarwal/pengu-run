import type { Rectangle, Vector2 } from '@/types';

/**
 * Camera system for smooth viewport following and bounds clamping.
 */
export class Camera {
  private x: number = 0;
  private y: number = 0;
  private width: number;
  private height: number;
  private worldWidth: number;
  private worldHeight: number;
  private smoothing: number = 0.1;

  constructor(
    viewportWidth: number,
    viewportHeight: number,
    worldWidth: number,
    worldHeight: number
  ) {
    this.width = viewportWidth;
    this.height = viewportHeight;
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
  }

  follow(targetX: number, targetY: number): void {
    const targetCameraX = targetX - this.width / 2;
    const targetCameraY = targetY - this.height / 2;
    this.x += (targetCameraX - this.x) * this.smoothing;
    this.y += (targetCameraY - this.y) * this.smoothing;
    this.clampToBounds();
  }

  setPosition(x: number, y: number): void {
    this.x = x - this.width / 2;
    this.y = y - this.height / 2;
    this.clampToBounds();
  }

  private clampToBounds(): void {
    this.x = Math.max(0, Math.min(this.x, this.worldWidth - this.width));
    this.y = Math.max(0, Math.min(this.y, this.worldHeight - this.height));
  }

  setWorldSize(width: number, height: number): void {
    this.worldWidth = width;
    this.worldHeight = height;
    this.clampToBounds();
  }

  setSmoothing(smoothing: number): void {
    this.smoothing = Math.max(0, Math.min(1, smoothing));
  }

  getOffset(): Vector2 {
    return { x: Math.round(this.x), y: Math.round(this.y) };
  }

  getViewport(): Rectangle {
    return { x: this.x, y: this.y, width: this.width, height: this.height };
  }

  screenToWorld(screenX: number, screenY: number): Vector2 {
    return { x: screenX + this.x, y: screenY + this.y };
  }

  worldToScreen(worldX: number, worldY: number): Vector2 {
    return { x: worldX - this.x, y: worldY - this.y };
  }
}
