import type { SpriteFrame, Animation } from '@/types';

/**
 * Sprite sheet with animation playback support.
 */
export class SpriteSheet {
  private image: HTMLImageElement;
  private animations: Map<string, Animation> = new Map();
  private currentAnimation: string = '';
  private currentFrame: number = 0;
  private frameTimer: number = 0;

  constructor(image: HTMLImageElement) {
    this.image = image;
  }

  getImage(): HTMLImageElement {
    return this.image;
  }

  defineAnimation(name: string, animation: Animation): void {
    this.animations.set(name, animation);
  }

  setAnimation(name: string): void {
    if (this.currentAnimation !== name) {
      this.currentAnimation = name;
      this.currentFrame = 0;
      this.frameTimer = 0;
    }
  }

  getCurrentAnimation(): string {
    return this.currentAnimation;
  }

  update(deltaTime: number): void {
    const animation = this.animations.get(this.currentAnimation);
    if (!animation) return;

    this.frameTimer += deltaTime;
    if (this.frameTimer >= animation.frameDuration) {
      this.frameTimer -= animation.frameDuration;
      this.currentFrame++;
      if (this.currentFrame >= animation.frames.length) {
        this.currentFrame = animation.loop ? 0 : animation.frames.length - 1;
      }
    }
  }

  getCurrentFrame(): SpriteFrame | null {
    const animation = this.animations.get(this.currentAnimation);
    if (!animation || animation.frames.length === 0) return null;
    return animation.frames[this.currentFrame];
  }

  getFrame(animationName: string, frameIndex: number): SpriteFrame | null {
    const animation = this.animations.get(animationName);
    if (!animation || frameIndex >= animation.frames.length) return null;
    return animation.frames[frameIndex];
  }

  getCurrentFrameIndex(): number {
    return this.currentFrame;
  }

  reset(): void {
    this.currentFrame = 0;
    this.frameTimer = 0;
  }
}

export function createFrameStrip(
  startX: number, startY: number, frameWidth: number, frameHeight: number, frameCount: number
): SpriteFrame[] {
  const frames: SpriteFrame[] = [];
  for (let i = 0; i < frameCount; i++) {
    frames.push({ x: startX + i * frameWidth, y: startY, width: frameWidth, height: frameHeight });
  }
  return frames;
}
