import { Entity } from '@/engine/Entity';
import { Physics } from '@/engine/Physics';
import { SpriteSheet, createFrameStrip } from '@/engine/SpriteSheet';
import type { 
  PlayerState, 
  PlayerAnimationState, 
  InputState, 
  Rectangle 
} from '@/types';
import { PHYSICS } from '@/types';
import type { Camera } from './Camera';
import type { Renderer } from '@/engine/Renderer';

interface PlayerPalette {
  body: string;
  head: string;
  belly: string;
  beak: string;
  blush: string;
  magnet: string;
}

/**
 * Player entity with coyote time and jump buffering for responsive controls.
 */
export class Player extends Entity {
  private renderer: Renderer;
  private spriteSheet: SpriteSheet | null = null;
  private palette: PlayerPalette;
  
  private isGrounded: boolean = false;
  private isFacingRight: boolean = true;
  private animationState: PlayerAnimationState = 'idle';
  
  // Input buffering for responsive controls
  private coyoteTimer: number = 0;
  private jumpBufferTimer: number = 0;
  
  // Coin magnet mechanics
  private hasCoinMagnet: boolean = false;
  private magnetTimer: number = 0;
  private magnetDuration: number = 2000; // 2 seconds
  private magnetRange: number = 150; // Magnet range in pixels
  private magnetEffect: Array<{x: number, y: number, opacity: number}> = [];

  // Versus mechanics
  private frozenTimer: number = 0;
  private snowballs: number = 0;
  private readonly maxSnowballs: number = 1;

  constructor(
    id: string,
    x: number,
    y: number,
    renderer: Renderer,
    spriteSheetImage: HTMLImageElement | null = null
  ) {
    super(id, x, y, 32, 32);
    this.renderer = renderer;
    this.palette = this.createPalette(id);
    
    if (spriteSheetImage) {
      this.setupSpriteSheet(spriteSheetImage);
    }
  }

  private createPalette(id: string): PlayerPalette {
    if (id === 'player2') {
      return {
        body: '#204a87',
        head: '#2d5fa8',
        belly: '#eef6ff',
        beak: '#ffb347',
        blush: 'rgba(173, 216, 255, 0.45)',
        magnet: 'rgba(120, 190, 255, 0.75)',
      };
    }

    return {
      body: '#1a1a2e',
      head: '#1a1a2e',
      belly: '#ffffff',
      beak: '#ff8c00',
      blush: 'rgba(255, 182, 193, 0.5)',
      magnet: 'rgba(100, 200, 255, 0.75)',
    };
  }

  private setupSpriteSheet(image: HTMLImageElement): void {
    this.spriteSheet = new SpriteSheet(image);
    this.spriteSheet.defineAnimation('idle', {
      frames: createFrameStrip(0, 0, 32, 32, 4),
      frameDuration: 200,
      loop: true,
    });
    this.spriteSheet.defineAnimation('walking', {
      frames: createFrameStrip(128, 0, 32, 32, 4),
      frameDuration: 100,
      loop: true,
    });
    this.spriteSheet.defineAnimation('jumping', {
      frames: createFrameStrip(0, 32, 32, 32, 1),
      frameDuration: 200,
      loop: false,
    });
    this.spriteSheet.defineAnimation('falling', {
      frames: createFrameStrip(32, 32, 32, 32, 1),
      frameDuration: 200,
      loop: false,
    });
    this.spriteSheet.setAnimation('idle');
  }

  update(deltaTime: number): void {
    if (this.coyoteTimer > 0) this.coyoteTimer -= deltaTime;
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= deltaTime;
    if (this.spriteSheet) this.spriteSheet.update(deltaTime);

    if (this.frozenTimer > 0) {
      this.frozenTimer = Math.max(0, this.frozenTimer - deltaTime);
      this.velocityX = 0;
      this.velocityY = 0;
      this.jumpBufferTimer = 0;
    }
    
    // Update coin magnet mechanics
    if (this.magnetTimer > 0) {
      this.magnetTimer -= deltaTime;
      
      // Add magnet visual effect
      this.magnetEffect.push({
        x: this.x + 16,
        y: this.y + 16,
        opacity: 1.0
      });
      
      // Limit effect length
      if (this.magnetEffect.length > 6) {
        this.magnetEffect.shift();
      }
      
      // Fade effect
      for (const effect of this.magnetEffect) {
        effect.opacity -= deltaTime * 0.002;
      }
      
      // End magnet
      if (this.magnetTimer <= 0) {
        this.hasCoinMagnet = false;
        this.magnetEffect = [];
      }
    }
  }

  handleInput(input: InputState): void {
    if (this.frozenTimer > 0) {
      this.velocityX = 0;
      this.velocityY = 0;
      this.jumpBufferTimer = 0;
      return;
    }

    // Normal movement
    if (input.left) {
      this.velocityX = -PHYSICS.PLAYER_SPEED;
      this.isFacingRight = false;
    } else if (input.right) {
      this.velocityX = PHYSICS.PLAYER_SPEED;
      this.isFacingRight = true;
    } else {
      this.velocityX = 0;
    }

    if (input.jumpJustPressed) {
      this.jumpBufferTimer = PHYSICS.JUMP_BUFFER_TIME;
    }
    if (this.jumpBufferTimer > 0 && this.canJump()) {
      this.jump();
      this.jumpBufferTimer = 0;
    }
  }

  private canJump(): boolean {
    return this.isGrounded || this.coyoteTimer > 0;
  }

  private jump(): void {
    this.velocityY = PHYSICS.PLAYER_JUMP_FORCE;
    this.isGrounded = false;
    this.coyoteTimer = 0;
  }

  applyPhysics(): void {
    this.velocityY = Physics.applyGravity(this.velocityY);
    this.x += this.velocityX;
    this.y += this.velocityY;
  }

  handlePlatformCollision(platforms: Rectangle[]): void {
    const wasGrounded = this.isGrounded;
    this.isGrounded = false;

    for (const platform of platforms) {
      if (Physics.checkCollision(this.getBounds(), platform)) {
        // Only land on platforms the player is actually above (with tolerance for fall speed)
        const playerBottom = this.y + this.height;
        const platformTop = platform.y;
        const canLandOn = playerBottom <= platformTop + PHYSICS.TERMINAL_VELOCITY + 1;

        const result = Physics.resolveCollision(
          this.getBounds(),
          platform,
          this.velocityX,
          this.velocityY
        );

        // If resolved as landing but player wasn't above, treat as horizontal collision instead
        if (result.side === 'bottom' && !canLandOn) {
          // Player entered from the side while falling - push them out horizontally
          const playerCenterX = this.x + this.width / 2;
          const platformCenterX = platform.x + platform.width / 2;
          if (playerCenterX < platformCenterX) {
            this.x = platform.x - this.width;
          } else {
            this.x = platform.x + platform.width;
          }
          this.velocityX = 0;
        } else {
          this.x = result.position.x;
          this.y = result.position.y;
          this.velocityX = result.velocityX;
          this.velocityY = result.velocityY;
          if (result.side === 'bottom') {
            this.isGrounded = true;
          }
        }
      }
    }

    // Start coyote time when walking off a ledge (not jumping)
    if (wasGrounded && !this.isGrounded && this.velocityY >= 0) {
      this.coyoteTimer = PHYSICS.COYOTE_TIME;
    }
    this.updateAnimationState();
  }

  private updateAnimationState(): void {
    let newState: PlayerAnimationState;
    if (!this.isGrounded) {
      newState = this.velocityY < 0 ? 'jumping' : 'falling';
    } else if (this.velocityX !== 0) {
      newState = 'walking';
    } else {
      newState = 'idle';
    }

    if (newState !== this.animationState) {
      this.animationState = newState;
      if (this.spriteSheet) {
        this.spriteSheet.setAnimation(newState);
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    if (!this.renderer.isVisible(this.getBounds(), camera)) return;

    // Draw coin magnet effect first (behind player)
    if (this.hasCoinMagnet && this.magnetEffect.length > 0) {
      const offset = camera.getOffset();
      
      // Draw magnet field
      ctx.save();
      ctx.strokeStyle = this.palette.magnet.replace('0.75', '0.3');
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(this.x + 16 - offset.x, this.y + 16 - offset.y, this.magnetRange, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      
      // Draw magnet particles
      for (const effect of this.magnetEffect) {
        if (effect.opacity <= 0) continue;
        
        const effectScreenX = effect.x - offset.x;
        const effectScreenY = effect.y - offset.y;
        
        ctx.fillStyle = this.palette.magnet.replace('0.75', `${effect.opacity * 0.6}`);
        ctx.beginPath();
        ctx.arc(effectScreenX, effectScreenY, 6, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = `rgba(255, 255, 255, ${effect.opacity * 0.8})`;
        ctx.beginPath();
        ctx.arc(effectScreenX, effectScreenY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (this.spriteSheet) {
      this.renderSprite(camera);
    } else {
      this.renderSolid(ctx, camera);
    }

    if (this.frozenTimer > 0) {
      const offset = camera.getOffset();
      const screenX = this.x - offset.x;
      const screenY = this.y - offset.y;

      ctx.save();
      ctx.fillStyle = 'rgba(180, 225, 255, 0.35)';
      ctx.strokeStyle = 'rgba(220, 245, 255, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(screenX - 2, screenY - 2, this.width + 4, this.height + 4, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    this.renderer.drawDebugHitbox(this.getBounds(), camera);
  }

  private renderSprite(camera: Camera): void {
    if (!this.spriteSheet) return;
    const frame = this.spriteSheet.getCurrentFrame();
    if (!frame) return;

    this.renderer.drawSprite(
      this.spriteSheet.getImage(),
      frame.x,
      frame.y,
      frame.width,
      frame.height,
      this.x,
      this.y,
      this.width,
      this.height,
      camera,
      !this.isFacingRight
    );
  }

  private renderSolid(ctx: CanvasRenderingContext2D, camera: Camera): void {
    const offset = camera.getOffset();
    const screenX = this.x - offset.x;
    const screenY = this.y - offset.y;

    // Cute penguin body - rounder shape
    ctx.fillStyle = this.palette.body;
    ctx.beginPath();
    ctx.ellipse(screenX + 16, screenY + 18, 12, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // White belly - heart shaped for cuteness
    ctx.fillStyle = this.palette.belly;
    ctx.beginPath();
    ctx.ellipse(screenX + 16, screenY + 20, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Cute round head
    ctx.fillStyle = this.palette.head;
    ctx.beginPath();
    ctx.arc(screenX + 16, screenY + 8, 9, 0, Math.PI * 2);
    ctx.fill();
    
    // Big cute eyes
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(screenX + 12, screenY + 6, 4, 0, Math.PI * 2);
    ctx.arc(screenX + 20, screenY + 6, 4, 0, Math.PI * 2);
    ctx.fill();
    
    // Sparkly eyes that face movement direction
    ctx.fillStyle = '#000000';
    if (this.isFacingRight) {
      // Eyes looking right
      ctx.beginPath();
      ctx.arc(screenX + 14, screenY + 7, 2, 0, Math.PI * 2);
      ctx.arc(screenX + 20, screenY + 7, 2, 0, Math.PI * 2);
      ctx.fill();
      
      // Eye sparkles facing right
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(screenX + 15, screenY + 6, 0.8, 0, Math.PI * 2);
      ctx.arc(screenX + 21, screenY + 6, 0.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Eyes looking left
      ctx.beginPath();
      ctx.arc(screenX + 12, screenY + 7, 2, 0, Math.PI * 2);
      ctx.arc(screenX + 18, screenY + 7, 2, 0, Math.PI * 2);
      ctx.fill();
      
      // Eye sparkles facing left
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(screenX + 11, screenY + 6, 0.8, 0, Math.PI * 2);
      ctx.arc(screenX + 17, screenY + 6, 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // Cute orange beak - smaller and cuter
    ctx.fillStyle = this.palette.beak;
    ctx.beginPath();
    ctx.moveTo(screenX + 16, screenY + 10);
    ctx.lineTo(screenX + 13, screenY + 12);
    ctx.lineTo(screenX + 19, screenY + 12);
    ctx.closePath();
    ctx.fill();
    
    // Cute little flippers - animated
    ctx.fillStyle = this.palette.beak;

    // Left flipper
    ctx.beginPath();
    ctx.ellipse(screenX + 8, screenY + 28, 4, 3, -0.3, 0, Math.PI * 2);
    ctx.fill();
    
    // Right flipper
    ctx.beginPath();
    ctx.ellipse(screenX + 24, screenY + 28, 4, 3, 0.3, 0, Math.PI * 2);
    ctx.fill();
    
    // Cute little feet
    ctx.fillStyle = this.palette.beak;
    const waddle = this.animationState === 'walking' ? 
      Math.sin(Date.now() * 0.015) * 1 : 0;
    
    ctx.beginPath();
    ctx.ellipse(screenX + 10 + waddle, screenY + 30, 3, 2, 0, 0, Math.PI * 2);
    ctx.ellipse(screenX + 22 - waddle, screenY + 30, 3, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Blush cheeks for extra cuteness!
    ctx.fillStyle = this.palette.blush;
    ctx.beginPath();
    ctx.arc(screenX + 10, screenY + 9, 2, 0, Math.PI * 2);
    ctx.arc(screenX + 22, screenY + 9, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  getIsGrounded(): boolean {
    return this.isGrounded;
  }

  getPlayerState(): PlayerState {
    return {
      ...this.getState(),
      isGrounded: this.isGrounded,
      isFacingRight: this.isFacingRight,
      animationState: this.animationState,
      animationFrame: this.spriteSheet?.getCurrentFrameIndex() ?? 0,
    };
  }

  setPlayerState(state: Partial<PlayerState>): void {
    this.setState(state);
    if (state.isGrounded !== undefined) this.isGrounded = state.isGrounded;
    if (state.isFacingRight !== undefined) this.isFacingRight = state.isFacingRight;
    if (state.animationState !== undefined) {
      this.animationState = state.animationState;
      if (this.spriteSheet) {
        this.spriteSheet.setAnimation(state.animationState);
      }
    }
  }

  enableCoinMagnet(): void {
    this.hasCoinMagnet = true;
    this.magnetTimer = this.magnetDuration;
  }

  hasCoinMagnetActive(): boolean {
    return this.hasCoinMagnet;
  }

  freeze(durationMs: number): void {
    this.frozenTimer = Math.max(this.frozenTimer, durationMs);
    this.velocityX = 0;
  }

  isFrozen(): boolean {
    return this.frozenTimer > 0;
  }

  getFrozenTimer(): number {
    return this.frozenTimer;
  }

  canBuySnowball(score: number, cost: number): boolean {
    return score >= cost && this.snowballs < this.maxSnowballs;
  }

  addSnowball(): boolean {
    if (this.snowballs >= this.maxSnowballs) return false;
    this.snowballs += 1;
    return true;
  }

  hasSnowball(): boolean {
    return this.snowballs > 0;
  }

  consumeSnowball(): boolean {
    if (this.snowballs <= 0) return false;
    this.snowballs -= 1;
    return true;
  }

  getSnowballCount(): number {
    return this.snowballs;
  }

  reset(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.velocityX = 0;
    this.velocityY = 0;
    this.isGrounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.animationState = 'idle';
    this.hasCoinMagnet = false;
    this.magnetTimer = 0;
    this.magnetEffect = [];
    this.frozenTimer = 0;
    this.snowballs = 0;
    if (this.spriteSheet) {
      this.spriteSheet.setAnimation('idle');
      this.spriteSheet.reset();
    }
  }
}
