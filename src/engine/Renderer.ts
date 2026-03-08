import type { Rectangle } from '@/types';
import type { Camera } from '@/game/Camera';

/**
 * Canvas rendering utilities with camera offset support.
 */
export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private canvas: HTMLCanvasElement;
  private debugMode: boolean = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get 2D rendering context');
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false;
  }

  getContext(): CanvasRenderingContext2D {
    return this.ctx;
  }

  getSize(): { width: number; height: number } {
    return { width: this.canvas.width, height: this.canvas.height };
  }

  clear(color: string = '#87CEEB'): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  drawRect(x: number, y: number, width: number, height: number, color: string, camera?: Camera): void {
    const offsetX = camera ? camera.getOffset().x : 0;
    const offsetY = camera ? camera.getOffset().y : 0;
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x - offsetX, y - offsetY, width, height);
  }

  drawRectOutline(x: number, y: number, width: number, height: number, color: string, lineWidth: number = 1, camera?: Camera): void {
    const offsetX = camera ? camera.getOffset().x : 0;
    const offsetY = camera ? camera.getOffset().y : 0;
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = lineWidth;
    this.ctx.strokeRect(x - offsetX, y - offsetY, width, height);
  }

  drawSprite(
    image: HTMLImageElement,
    srcX: number, srcY: number, srcWidth: number, srcHeight: number,
    destX: number, destY: number, destWidth: number, destHeight: number,
    camera?: Camera, flipX: boolean = false
  ): void {
    const offsetX = camera ? camera.getOffset().x : 0;
    const offsetY = camera ? camera.getOffset().y : 0;
    const x = destX - offsetX;
    const y = destY - offsetY;

    this.ctx.save();
    if (flipX) {
      this.ctx.translate(x + destWidth, y);
      this.ctx.scale(-1, 1);
      this.ctx.drawImage(image, srcX, srcY, srcWidth, srcHeight, 0, 0, destWidth, destHeight);
    } else {
      this.ctx.drawImage(image, srcX, srcY, srcWidth, srcHeight, x, y, destWidth, destHeight);
    }
    this.ctx.restore();
  }

  drawText(text: string, x: number, y: number, color: string = '#ffffff', font: string = '16px monospace', camera?: Camera): void {
    const offsetX = camera ? camera.getOffset().x : 0;
    const offsetY = camera ? camera.getOffset().y : 0;
    this.ctx.fillStyle = color;
    this.ctx.font = font;
    this.ctx.fillText(text, x - offsetX, y - offsetY);
  }

  drawDebugHitbox(bounds: Rectangle, camera?: Camera): void {
    if (!this.debugMode) return;
    this.drawRectOutline(bounds.x, bounds.y, bounds.width, bounds.height, 'rgba(255, 0, 0, 0.5)', 2, camera);
  }

  setDebugMode(enabled: boolean): void {
    this.debugMode = enabled;
  }

  isDebugMode(): boolean {
    return this.debugMode;
  }

  isVisible(bounds: Rectangle, camera: Camera): boolean {
    const viewport = camera.getViewport();
    return (
      bounds.x + bounds.width > viewport.x &&
      bounds.x < viewport.x + viewport.width &&
      bounds.y + bounds.height > viewport.y &&
      bounds.y < viewport.y + viewport.height
    );
  }
}
