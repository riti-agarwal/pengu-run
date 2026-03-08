import { Entity } from '@/engine/Entity';
import type { Vector2, CoinState } from '@/types';
import type { Camera } from './Camera';
import type { Renderer } from '@/engine/Renderer';
import type { SpriteSheet } from '@/engine/SpriteSheet';

/**
 * Collectible coin entity with spinning animation.
 */
export class Coin extends Entity {
  private renderer: Renderer;
  private spriteSheet: SpriteSheet | null;
  private collected: boolean = false;
  private animationTime: number = 0;
  private bobOffset: number = 0;
  private bobSpeed: number = 0.003;
  private bobAmount: number = 4;
  private frameIndex: number = 0;
  private frameTimer: number = 0;
  private frameDuration: number = 150;
  private frameCount: number = 4;

  constructor(
    id: string,
    position: Vector2,
    renderer: Renderer,
    spriteSheet: SpriteSheet | null = null
  ) {
    super(id, position.x, position.y, 24, 24);
    this.renderer = renderer;
    this.spriteSheet = spriteSheet;
    this.animationTime = Math.random() * Math.PI * 2;
  }

  update(deltaTime: number): void {
    if (this.collected) return;

    this.animationTime += deltaTime * this.bobSpeed;
    this.bobOffset = Math.sin(this.animationTime) * this.bobAmount;

    this.frameTimer += deltaTime;
    if (this.frameTimer >= this.frameDuration) {
      this.frameTimer -= this.frameDuration;
      this.frameIndex = (this.frameIndex + 1) % this.frameCount;
    }
  }

  render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    if (this.collected) return;
    if (!this.renderer.isVisible(this.getBounds(), camera)) return;

    const renderY = this.y + this.bobOffset;
    if (this.spriteSheet) {
      this.renderSprite(camera, renderY);
    } else {
      this.renderSolid(ctx, camera, renderY);
    }
    this.renderer.drawDebugHitbox(this.getBounds(), camera);
  }

  private renderSprite(camera: Camera, renderY: number): void {
    if (!this.spriteSheet) return;
    const image = this.spriteSheet.getImage();
    this.renderer.drawSprite(
      image, this.frameIndex * 16, 64, 16, 16,
      this.x, renderY, this.width, this.height, camera
    );
  }

  private renderSolid(ctx: CanvasRenderingContext2D, camera: Camera, renderY: number): void {
    const offset = camera.getOffset();
    const screenX = this.x - offset.x + this.width / 2;
    const screenY = renderY - offset.y + this.height / 2;
    const radius = this.width / 2 - 2;
    const scaleX = Math.cos(this.animationTime * 2);
    
    ctx.save();
    ctx.translate(screenX, screenY);
    ctx.scale(Math.abs(scaleX) * 0.3 + 0.7, 1);
    
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd700';
    ctx.fill();
    
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.7, 0, Math.PI * 2);
    ctx.fillStyle = '#ffec8b';
    ctx.fill();
    
    ctx.beginPath();
    ctx.arc(-radius * 0.3, -radius * 0.3, radius * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.fill();
    
    ctx.restore();
  }

  collect(): void {
    this.collected = true;
  }

  isCollected(): boolean {
    return this.collected;
  }

  getCoinState(): CoinState {
    return { id: this.id, x: this.x, y: this.y, collected: this.collected, points: 100 };
  }

  setCoinState(state: Partial<CoinState>): void {
    if (state.collected !== undefined) this.collected = state.collected;
  }
}
