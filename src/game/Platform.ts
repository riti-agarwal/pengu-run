import { Entity } from '@/engine/Entity';
import type { PlatformData } from '@/types';
import type { Camera } from './Camera';
import type { Renderer } from '@/engine/Renderer';
import type { SpriteSheet } from '@/engine/SpriteSheet';

/**
 * Static platform entity that players can stand on.
 */
export class Platform extends Entity {
  private renderer: Renderer;
  private spriteSheet: SpriteSheet | null;
  private tileSize: number = 32;
  private baseY: number;
  private movementAmplitude: number;
  private movementSpeed: number;
  private movementPhase: number;

  constructor(
    id: string,
    data: PlatformData,
    renderer: Renderer,
    spriteSheet: SpriteSheet | null = null
  ) {
    super(id, data.x, data.y, data.width, data.height);
    this.renderer = renderer;
    this.spriteSheet = spriteSheet;
    this.baseY = data.y;
    this.movementAmplitude = data.height <= 20 ? 18 : 0;
    this.movementSpeed = 0.0018;
    this.movementPhase = Math.random() * Math.PI * 2;
  }

  update(deltaTime: number): void {
    if (this.movementAmplitude <= 0) return;
    this.movementPhase += deltaTime * this.movementSpeed;
    this.y = this.baseY + Math.sin(this.movementPhase) * this.movementAmplitude;
  }

  render(_ctx: CanvasRenderingContext2D, camera: Camera): void {
    if (!this.renderer.isVisible(this.getBounds(), camera)) return;
    if (this.spriteSheet) {
      this.renderTiled(camera);
    } else {
      this.renderSolid(camera);
    }
    this.renderer.drawDebugHitbox(this.getBounds(), camera);
  }

  private renderTiled(camera: Camera): void {
    if (!this.spriteSheet) return;

    const image = this.spriteSheet.getImage();
    const tilesX = Math.ceil(this.width / this.tileSize);
    const tilesY = Math.ceil(this.height / this.tileSize);

    for (let ty = 0; ty < tilesY; ty++) {
      for (let tx = 0; tx < tilesX; tx++) {
        const isTop = ty === 0;
        const isLeft = tx === 0;
        const isRight = tx === tilesX - 1;

        let spriteX = 32;
        let spriteY = isTop ? 0 : 32;

        if (isLeft && tilesX > 1) spriteX = 0;
        else if (isRight && tilesX > 1) spriteX = 64;

        this.renderer.drawSprite(
          image, spriteX, spriteY, 32, 32,
          this.x + tx * this.tileSize,
          this.y + ty * this.tileSize,
          this.tileSize, this.tileSize, camera
        );
      }
    }
  }

  private renderSolid(camera: Camera): void {
    // Ice/snow platform surface
    this.renderer.drawRect(this.x, this.y, this.width, this.height, '#f0f8ff', camera);
    
    // Snow texture effect with subtle gradient
    if (this.height >= 4) {
      this.renderer.drawRect(this.x, this.y, this.width, 4, 'rgba(255, 255, 255, 0.8)', camera);
    }
    
    // Ice crystals/snow texture
    if (this.height >= 8) {
      // Add some snow bumps for texture
      this.renderer.drawRect(this.x + 4, this.y + 6, 3, 2, 'rgba(220, 240, 255, 0.6)', camera);
      this.renderer.drawRect(this.x + 12, this.y + 4, 2, 3, 'rgba(220, 240, 255, 0.6)', camera);
      this.renderer.drawRect(this.x + 20, this.y + 7, 4, 2, 'rgba(220, 240, 255, 0.6)', camera);
    }
    
    // Ice border with slight blue tint
    this.renderer.drawRectOutline(this.x, this.y, this.width, this.height, '#b8d4e3', 2, camera);
    
    // Add ice shine effect for wider platforms
    if (this.width > 60) {
      this.renderer.drawRect(this.x + 10, this.y + 2, this.width - 20, 1, 'rgba(255, 255, 255, 0.9)', camera);
    }
  }
}
