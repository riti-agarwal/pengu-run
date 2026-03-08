import { Entity } from '@/engine/Entity';
import type { PlayerId, Vector2 } from '@/types';
import type { Camera } from './Camera';
import type { Renderer } from '@/engine/Renderer';
import type { SpriteSheet } from '@/engine/SpriteSheet';

/**
 * Rock collectible entity - simple and easy to collect.
 */
export class Rock extends Entity {
  private renderer: Renderer;
  private spriteSheet: SpriteSheet | null;
  private collectedBy: Record<PlayerId, boolean> = { player1: false, player2: false };

  constructor(
    id: string,
    position: Vector2,
    renderer: Renderer,
    spriteSheet: SpriteSheet | null = null
  ) {
    super(id, position.x, position.y, 20, 20);
    this.renderer = renderer;
    this.spriteSheet = spriteSheet;
  }

  update(_deltaTime: number): void {
    // Rocks don't animate - they're just rocks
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
      image, 0, 0, 20, 20,
      this.x, this.y, this.width, this.height, camera
    );
  }

  private renderSolid(ctx: CanvasRenderingContext2D, camera: Camera): void {
    const offset = camera.getOffset();
    const screenX = this.x - offset.x;
    const screenY = this.y - offset.y;
    
    ctx.save();
    ctx.translate(screenX + this.width / 2, screenY + this.height / 2);
    
    // Main rock body (gray)
    ctx.fillStyle = '#8b8680';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    
    // Rock texture/darker areas
    ctx.fillStyle = '#696969';
    ctx.beginPath();
    ctx.ellipse(-2, -1, 3, 2, 0.2, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.beginPath();
    ctx.ellipse(3, 2, 2, 2, -0.1, 0, Math.PI * 2);
    ctx.fill();
    
    // Rock highlight
    ctx.fillStyle = '#a9a9a9';
    ctx.beginPath();
    ctx.ellipse(-1, -3, 2, 1.5, 0.4, 0, Math.PI * 2);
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
    return 100; // Rocks are worth 100 points (1x coin value)
  }

  reset(): void {
    this.collectedBy = { player1: false, player2: false };
  }
}
