/**
 * Simple snowflake class for background animation
 */
import type { Camera } from './Camera';

export class Snowflake {
  x: number = 0;
  y: number = 0;
  size: number = 0;
  speed: number = 0;
  drift: number = 0;
  opacity: number = 0;

  constructor(levelWidth: number, levelHeight: number) {
    this.reset(levelWidth, levelHeight);
  }

  reset(levelWidth: number, _levelHeight: number): void {
    this.x = Math.random() * levelWidth;
    this.y = -10; // Start above the screen
    this.size = Math.random() * 3 + 1; // 1-4 pixels
    this.speed = Math.random() * 1 + 0.5; // 0.5-1.5 pixels per frame
    this.drift = Math.random() * 0.5 - 0.25; // -0.25 to 0.25 horizontal drift
    this.opacity = Math.random() * 0.6 + 0.4; // 0.4-1.0 opacity
  }

  update(deltaTime: number, levelWidth: number, levelHeight: number): void {
    // Update position
    this.y += this.speed * deltaTime * 0.06; // Scale deltaTime to reasonable speed
    this.x += this.drift * deltaTime * 0.06;

    // Reset if out of bounds
    if (this.y > levelHeight + 10) {
      this.y = -10;
      this.x = Math.random() * levelWidth;
    }

    // Wrap horizontally
    if (this.x < -10) {
      this.x = levelWidth + 10;
    } else if (this.x > levelWidth + 10) {
      this.x = -10;
    }
  }

  render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    const offset = camera.getOffset();
    const viewport = camera.getViewport();
    const screenX = this.x - offset.x;
    const screenY = this.y - offset.y;

    // Only render if visible on screen
    if (screenX < -10 || screenX > viewport.width + 10 || 
        screenY < -10 || screenY > viewport.height + 10) {
      return;
    }

    ctx.save();
    ctx.fillStyle = `rgba(255, 255, 255, ${this.opacity})`;
    ctx.beginPath();
    ctx.arc(screenX, screenY, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
