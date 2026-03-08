import { Entity } from '@/engine/Entity';
import type { Vector2 } from '@/types';
import type { Camera } from './Camera';
import type { Renderer } from '@/engine/Renderer';
import type { SpriteSheet } from '@/engine/SpriteSheet';

/**
 * Seal enemy that pops up from water to eat the penguin
 */
export class Seal extends Entity {
  private renderer: Renderer;
  private spriteSheet: SpriteSheet | null;
  private isActive: boolean = false;
  private popUpTimer: number = 0;
  private popUpDuration: number = 2000; // 2 seconds
  private hideDuration: number = 3000; // 3 seconds hidden
  private animationTime: number = 0;
  private startY: number;
  private targetY: number;
  private isAttacking: boolean = false;

  constructor(
    id: string,
    position: Vector2,
    renderer: Renderer,
    spriteSheet: SpriteSheet | null = null
  ) {
    super(id, position.x, position.y, 40, 20);
    this.renderer = renderer;
    this.spriteSheet = spriteSheet;
    this.startY = position.y;
    this.targetY = position.y - 15; // Pop up 15 pixels
    this.popUpTimer = Math.random() * this.hideDuration; // Random initial timing
  }

  update(deltaTime: number): void {
    this.animationTime += deltaTime;
    this.popUpTimer -= deltaTime;

    // Handle pop up / hide cycle
    if (this.popUpTimer <= 0) {
      if (!this.isActive) {
        // Start popping up
        this.isActive = true;
        this.popUpTimer = this.popUpDuration;
      } else {
        // Start hiding
        this.isActive = false;
        this.popUpTimer = this.hideDuration;
      }
    }

    // Smooth vertical movement
    const targetY = this.isActive ? this.targetY : this.startY;
    const currentY = this.y;
    const diff = targetY - currentY;
    this.y += diff * 0.1; // Smooth easing

    // Check if close enough to target to snap
    if (Math.abs(diff) < 0.5) {
      this.y = targetY;
    }

    this.isAttacking = this.isActive && Math.abs(this.y - this.targetY) < 1;
  }

  render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    if (!this.renderer.isVisible(this.getBounds(), camera)) return;

    if (this.spriteSheet) {
      this.renderSprite(camera);
    } else {
      this.renderSolid(ctx, camera);
    }
    this.renderer.drawDebugHitbox(this.getBounds(), camera);
  }

  private renderSprite(camera: Camera): void {
    if (!this.spriteSheet) return;
    const image = this.spriteSheet.getImage();
    this.renderer.drawSprite(
      image, 0, 0, 40, 20,
      this.x, this.y, this.width, this.height, camera
    );
  }

  private renderSolid(ctx: CanvasRenderingContext2D, camera: Camera): void {
    const offset = camera.getOffset();
    const screenX = this.x - offset.x;
    const screenY = this.y - offset.y;

    // Seal body (gray/brown)
    ctx.fillStyle = '#8B7355';
    ctx.beginPath();
    ctx.ellipse(screenX + 20, screenY + 10, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Seal head
    ctx.fillStyle = '#9B8565';
    ctx.beginPath();
    ctx.ellipse(screenX + 8, screenY + 10, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes (when active)
    if (this.isActive) {
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(screenX + 6, screenY + 8, 2, 0, Math.PI * 2);
      ctx.arc(screenX + 10, screenY + 8, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flippers
    ctx.fillStyle = '#8B7355';
    ctx.beginPath();
    ctx.ellipse(screenX + 15, screenY + 12, 6, 3, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(screenX + 25, screenY + 12, 6, 3, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Water splash effect when popping up
    if (this.isActive && Math.abs(this.y - this.targetY) > 2) {
      ctx.fillStyle = 'rgba(135, 206, 250, 0.6)';
      const splashOffset = Math.sin(this.animationTime * 0.01) * 2;
      ctx.beginPath();
      ctx.arc(screenX + 20, screenY + 18, 12 + splashOffset, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  isDangerous(): boolean {
    return this.isAttacking;
  }

  reset(): void {
    this.isActive = false;
    this.y = this.startY;
    this.popUpTimer = Math.random() * this.hideDuration;
    this.isAttacking = false;
  }
}
