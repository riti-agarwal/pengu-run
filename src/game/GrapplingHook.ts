import { Entity } from '@/engine/Entity';
import type { PlayerId, Vector2 } from '@/types';
import type { Camera } from './Camera';
import type { Renderer } from '@/engine/Renderer';
import type { SpriteSheet } from '@/engine/SpriteSheet';

/**
 * Grappling Hook power-up that enables coin magnet ability
 */
export class GrapplingHook extends Entity {
  private renderer: Renderer;
  private spriteSheet: SpriteSheet | null;
  private collectedBy: Record<PlayerId, boolean> = { player1: false, player2: false };
  private animationTime: number = 0;
  private floatOffset: number = 0;
  private rotation: number = 0;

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
    if (this.collectedBy.player1 && this.collectedBy.player2) return;

    this.animationTime += deltaTime * 0.003;
    this.floatOffset = Math.sin(this.animationTime) * 4;
    this.rotation += deltaTime * 0.002;
  }

  render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    if (this.collectedBy.player1 && this.collectedBy.player2) return;
    if (!this.renderer.isVisible(this.getBounds(), camera)) return;

    if (this.spriteSheet) {
      this.renderSprite(camera);
    } else {
      this.renderSolid(ctx, camera);
    }
    this.renderer.drawDebugHitbox(this.getBounds(), camera);
  }

  renderForPlayer(ctx: CanvasRenderingContext2D, camera: Camera, playerId: PlayerId): void {
    if (this.collectedBy[playerId]) return;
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
      image, 0, 0, 24, 24,
      this.x, this.y + this.floatOffset, this.width, this.height, camera
    );
  }

  private renderSolid(ctx: CanvasRenderingContext2D, camera: Camera): void {
    const offset = camera.getOffset();
    const screenX = this.x - offset.x;
    const screenY = this.y - offset.y + this.floatOffset;

    ctx.save();
    ctx.translate(screenX + 12, screenY + 12);
    ctx.rotate(this.rotation);

    // Grappling hook body (metallic gray)
    ctx.fillStyle = '#8B8B8B';
    ctx.fillRect(-8, -2, 16, 4);
    
    // Hook end
    ctx.strokeStyle = '#8B8B8B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(8, 0, 4, Math.PI * 0.5, Math.PI * 1.5, true);
    ctx.stroke();
    
    // Rope coil
    ctx.strokeStyle = '#8B4513';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(-6 + i * 4, 0, 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Magnetic field effect
    const pulseIntensity = (Math.sin(this.animationTime * 3) + 1) * 0.3;
    ctx.strokeStyle = `rgba(100, 200, 255, ${pulseIntensity})`;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  collect(playerId?: PlayerId): void {
    if (playerId) {
      this.collectedBy[playerId] = true;
      return;
    }
    this.collectedBy.player1 = true;
    this.collectedBy.player2 = true;
  }

  isCollected(playerId?: PlayerId): boolean {
    if (playerId) return this.collectedBy[playerId];
    return this.collectedBy.player1 && this.collectedBy.player2;
  }

  reset(): void {
    this.collectedBy = { player1: false, player2: false };
    this.animationTime = Math.random() * Math.PI * 2;
  }
}
