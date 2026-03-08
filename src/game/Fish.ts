import { Entity } from '@/engine/Entity';
import type { PlayerId, Vector2 } from '@/types';
import type { Camera } from './Camera';
import type { Renderer } from '@/engine/Renderer';
import type { SpriteSheet } from '@/engine/SpriteSheet';

/**
 * Fish collectible entity with swimming animation.
 */
export class Fish extends Entity {
  private renderer: Renderer;
  private spriteSheet: SpriteSheet | null;
  private collectedBy: Record<PlayerId, boolean> = { player1: false, player2: false };
  private animationTime: number = 0;
  private swimOffset: number = 0;
  private swimSpeed: number = 0.002;
  private swimAmount: number = 3;

  constructor(
    id: string,
    position: Vector2,
    renderer: Renderer,
    spriteSheet: SpriteSheet | null = null
  ) {
    super(id, position.x, position.y, 32, 16);
    this.renderer = renderer;
    this.spriteSheet = spriteSheet;
    this.animationTime = Math.random() * Math.PI * 2;
  }

  update(deltaTime: number): void {
    if (this.collectedBy.player1 && this.collectedBy.player2) return;

    this.animationTime += deltaTime * this.swimSpeed;
    this.swimOffset = Math.sin(this.animationTime) * this.swimAmount;
  }

  render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    if (this.collectedBy.player1 && this.collectedBy.player2) return;
    if (!this.renderer.isVisible(this.getBounds(), camera)) return;

    const renderY = this.y + this.swimOffset;
    if (this.spriteSheet) {
      this.renderSprite(camera, renderY);
    } else {
      this.renderSolid(ctx, camera, renderY);
    }
    this.renderer.drawDebugHitbox(this.getBounds(), camera);
  }

  renderForPlayer(ctx: CanvasRenderingContext2D, camera: Camera, playerId: PlayerId): void {
    if (this.collectedBy[playerId]) return;
    if (!this.renderer.isVisible(this.getBounds(), camera)) return;

    const renderY = this.y + this.swimOffset;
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
      image, 0, 0, 32, 16,
      this.x, renderY, this.width, this.height, camera
    );
  }

  private renderSolid(ctx: CanvasRenderingContext2D, camera: Camera, renderY: number): void {
    const offset = camera.getOffset();
    const screenX = this.x - offset.x;
    const screenY = renderY - offset.y;
    
    ctx.save();
    ctx.translate(screenX + this.width / 2, screenY + this.height / 2);
    
    // Fish body (orange/salmon color)
    ctx.fillStyle = '#ff6b35';
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Fish tail
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-18, -4);
    ctx.lineTo(-18, 4);
    ctx.closePath();
    ctx.fill();
    
    // Fish eye
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(8, -2, 3, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(9, -2, 1.5, 0, Math.PI * 2);
    ctx.fill();
    
    // Fish fins
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath();
    ctx.ellipse(0, 4, 4, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Shiny highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.ellipse(-2, -3, 6, 2, -0.2, 0, Math.PI * 2);
    ctx.fill();
    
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

  getPoints(): number {
    return 200; // Fish are worth 200 points (2x coin value)
  }

  reset(): void {
    this.collectedBy = { player1: false, player2: false };
    this.animationTime = Math.random() * Math.PI * 2;
  }
}
