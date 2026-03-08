import { Entity } from '@/engine/Entity';
import type { GoalData } from '@/types';
import type { Camera } from './Camera';
import type { Renderer } from '@/engine/Renderer';
import type { SpriteSheet } from '@/engine/SpriteSheet';

/**
 * Goal entity that marks the end of a level.
 */
export class Goal extends Entity {
  private renderer: Renderer;
  private spriteSheet: SpriteSheet | null;
  private animationTime: number = 0;
  private waveSpeed: number = 0.005;
  private frameIndex: number = 0;
  private frameTimer: number = 0;
  private frameDuration: number = 200;
  private frameCount: number = 2;

  constructor(
    id: string,
    data: GoalData,
    renderer: Renderer,
    spriteSheet: SpriteSheet | null = null
  ) {
    super(id, data.x, data.y - 64, 32, 64);
    this.renderer = renderer;
    this.spriteSheet = spriteSheet;
  }

  update(deltaTime: number): void {
    this.animationTime += deltaTime * this.waveSpeed;
    this.frameTimer += deltaTime;
    if (this.frameTimer >= this.frameDuration) {
      this.frameTimer -= this.frameDuration;
      this.frameIndex = (this.frameIndex + 1) % this.frameCount;
    }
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
    
    // Draw the full igloo sprite (64x64) scaled to fit the goal bounds
    this.renderer.drawSprite(
      image, 0, 0, 64, 64,  // Full SVG sprite area
      this.x, this.y, this.width, this.height, camera
    );
  }

  private renderSolid(ctx: CanvasRenderingContext2D, camera: Camera): void {
    const offset = camera.getOffset();
    const screenX = this.x - offset.x;
    const screenY = this.y - offset.y;

    // Ground/snow base
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(screenX - 15, screenY + 50, 70, 10);
    
    // Snow blocks forming the dome - individual blocks
    const snowBlockColor = '#f8f8f8';
    const snowBlockOutline = '#e0e0e0';
    const blockWidth = 12;
    const blockHeight = 10;
    
    // Function to draw a single block with outline
    const drawBlock = (x: number, y: number) => {
      ctx.fillStyle = snowBlockColor;
      ctx.fillRect(x, y, blockWidth, blockHeight);
      ctx.strokeStyle = snowBlockOutline;
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, blockWidth, blockHeight);
    };

    // Bottom row (widest) - 5 blocks
    let currentY = screenY + 40;
    let startX = screenX + 8;
    for (let i = 0; i < 5; i++) {
      drawBlock(startX + i * blockWidth, currentY);
    }

    // Second row - 4 blocks, centered
    currentY -= blockHeight;
    startX = screenX + 14;
    for (let i = 0; i < 4; i++) {
      drawBlock(startX + i * blockWidth, currentY);
    }

    // Third row - 4 blocks, slightly offset
    currentY -= blockHeight;
    startX = screenX + 14;
    for (let i = 0; i < 4; i++) {
      drawBlock(startX + i * blockWidth, currentY);
    }

    // Fourth row - 3 blocks, centered
    currentY -= blockHeight;
    startX = screenX + 20;
    for (let i = 0; i < 3; i++) {
      drawBlock(startX + i * blockWidth, currentY);
    }

    // Fifth row - 2 blocks, centered
    currentY -= blockHeight;
    startX = screenX + 26;
    for (let i = 0; i < 2; i++) {
      drawBlock(startX + i * blockWidth, currentY);
    }

    // Sixth row (topmost block) - 1 block, centered
    currentY -= blockHeight;
    startX = screenX + 32;
    drawBlock(startX, currentY);

    // Igloo entrance - cut through the snow blocks
    ctx.fillStyle = '#2c3e50'; // Dark entrance
    ctx.beginPath();
    ctx.arc(screenX + 32, screenY + 50, 10, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    
    // Simple entrance glow
    const glowIntensity = Math.sin(this.animationTime * 2) * 0.2 + 0.8;
    ctx.fillStyle = `rgba(150, 200, 255, ${glowIntensity * 0.3})`;
    ctx.beginPath();
    ctx.arc(screenX + 32, screenY + 50, 15, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
  }
}
