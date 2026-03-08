import type { Rectangle, CollisionSide, Vector2 } from '@/types';
import { PHYSICS } from '@/types';

/**
 * AABB collision detection and resolution.
 */
export class Physics {
  static checkCollision(a: Rectangle, b: Rectangle): boolean {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  static getOverlap(a: Rectangle, b: Rectangle): Vector2 {
    if (!this.checkCollision(a, b)) return { x: 0, y: 0 };
    return {
      x: Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x),
      y: Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y),
    };
  }

  static getCollisionSide(
    a: Rectangle,
    b: Rectangle,
    velocityX: number,
    velocityY: number
  ): CollisionSide {
    if (!this.checkCollision(a, b)) return 'none';

    const overlap = this.getOverlap(a, b);
    
    if (overlap.x < overlap.y) {
      if (velocityX > 0) return 'right';
      if (velocityX < 0) return 'left';
      const aCenterX = a.x + a.width / 2;
      const bCenterX = b.x + b.width / 2;
      return aCenterX < bCenterX ? 'right' : 'left';
    } else {
      if (velocityY > 0) return 'bottom';
      if (velocityY < 0) return 'top';
      const aCenterY = a.y + a.height / 2;
      const bCenterY = b.y + b.height / 2;
      return aCenterY < bCenterY ? 'bottom' : 'top';
    }
  }

  static applyGravity(velocityY: number): number {
    return Math.min(velocityY + PHYSICS.GRAVITY, PHYSICS.TERMINAL_VELOCITY);
  }

  static resolveCollision(
    a: Rectangle,
    b: Rectangle,
    velocityX: number,
    velocityY: number
  ): { position: Vector2; velocityX: number; velocityY: number; side: CollisionSide } {
    const side = this.getCollisionSide(a, b, velocityX, velocityY);
    const overlap = this.getOverlap(a, b);
    
    let newX = a.x;
    let newY = a.y;
    let newVelocityX = velocityX;
    let newVelocityY = velocityY;

    switch (side) {
      case 'bottom':
        newY = b.y - a.height;
        newVelocityY = 0;
        break;
      case 'top':
        newY = b.y + b.height;
        newVelocityY = 0;
        break;
      case 'left':
        newX = b.x + b.width;
        newVelocityX = 0;
        break;
      case 'right':
        newX = b.x - a.width;
        newVelocityX = 0;
        break;
      default:
        if (overlap.x < overlap.y) {
          const aCenterX = a.x + a.width / 2;
          const bCenterX = b.x + b.width / 2;
          newX = aCenterX < bCenterX ? b.x - a.width : b.x + b.width;
          newVelocityX = 0;
        } else {
          const aCenterY = a.y + a.height / 2;
          const bCenterY = b.y + b.height / 2;
          newY = aCenterY < bCenterY ? b.y - a.height : b.y + b.height;
          newVelocityY = 0;
        }
    }

    return { position: { x: newX, y: newY }, velocityX: newVelocityX, velocityY: newVelocityY, side };
  }

  static pointInRect(point: Vector2, rect: Rectangle): boolean {
    return (
      point.x >= rect.x &&
      point.x <= rect.x + rect.width &&
      point.y >= rect.y &&
      point.y <= rect.y + rect.height
    );
  }

  static distance(a: Vector2, b: Vector2): number {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
}
