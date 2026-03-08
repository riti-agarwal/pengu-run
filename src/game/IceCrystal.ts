import { Entity } from '@/engine/Entity';
import type { Vector2 } from '@/types';
import type { Camera } from './Camera';
import type { Renderer } from '@/engine/Renderer';
import type { SpriteSheet } from '@/engine/SpriteSheet';

/**
 * Ice Crystal power-up that enables ice slide dash ability
 */
export class IceCrystal extends Entity {
  private renderer: Renderer;
  private spriteSheet: SpriteSheet | null;
  private collected: boolean = false;
  private animationTime: number = 0;
  private floatOffset: number = 0;
  private sparkleIntensity: number = 0;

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

    this.animationTime += deltaTime * 0.003;
    this.floatOffset = Math.sin(this.animationTime) * 4;
    this.sparkleIntensity = (Math.sin(this.animationTime * 2) + 1) * 0.5;
  }

  render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    if (this.collected) return;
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

    // Ice crystal hexagon shape
    ctx.save();
    ctx.translate(screenX + 12, screenY + 12);
    
    // Main crystal body (light blue ice)
    ctx.fillStyle = '#B8E6F5';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i;
      const x = Math.cos(angle) * 10;
      const y = Math.sin(angle) * 10;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    // Inner crystal (darker blue)
    ctx.fillStyle = '#87CEEB';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i;
      const x = Math.cos(angle) * 6;
      const y = Math.sin(angle) * 6;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    // Crystal core (bright center)
    ctx.fillStyle = '#E0F6FF';
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();

    // Sparkle effects
    ctx.fillStyle = `rgba(255, 255, 255, ${this.sparkleIntensity})`;
    
    // Sparkle points
    const sparkles = [
      { x: 0, y: -8 },
      { x: 7, y: -4 },
      { x: 7, y: 4 },
      { x: 0, y: 8 },
      { x: -7, y: 4 },
      { x: -7, y: -4 }
    ];

    for (const sparkle of sparkles) {
      ctx.beginPath();
      ctx.arc(sparkle.x, sparkle.y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rotating sparkle lines
    ctx.strokeStyle = `rgba(255, 255, 255, ${this.sparkleIntensity * 0.8})`;
    ctx.lineWidth = 1;
    const rotation = this.animationTime * 2;
    
    for (let i = 0; i < 3; i++) {
      const angle = rotation + (Math.PI * 2 / 3) * i;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle) * 12, Math.sin(angle) * 12);
      ctx.stroke();
    }

    ctx.restore();
  }

  collect(): void {
    this.collected = true;
  }

  isCollected(): boolean {
    return this.collected;
  }

  reset(): void {
    this.collected = false;
    this.animationTime = Math.random() * Math.PI * 2;
  }
}
