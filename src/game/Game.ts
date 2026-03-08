import { Renderer } from '@/engine/Renderer';
import { Physics } from '@/engine/Physics';
import { Player } from './Player';
import { Level } from './Level';
import { Camera } from './Camera';
import { Input } from './Input';
import { Snowflake } from './Snowflake';
import type { GameState, LevelData } from '@/types';

/**
 * Main game class using a fixed timestep loop for consistent physics.
 */
export class Game {
  private renderer: Renderer;
  private player: Player;
  private level: Level;
  private camera: Camera;
  private input: Input;
  
  private score: number = 0;
  private isComplete: boolean = false;
  private isPaused: boolean = false;
  
  // Snow effect
  private snowflakes: Snowflake[] = [];
  private readonly SNOWFLAKE_COUNT = 50;
  
  // Fixed timestep ensures deterministic physics
  private readonly TIMESTEP = 1000 / 60;
  private accumulator: number = 0;
  private lastTime: number = 0;
  private isRunning: boolean = false;
  
  private onScoreChange?: (score: number) => void;
  private onCoinsChange?: (collected: number, total: number) => void;
  private onLevelComplete?: () => void;

  constructor(canvas: HTMLCanvasElement, levelData: LevelData) {
    this.renderer = new Renderer(canvas);
    this.input = new Input();
    this.camera = new Camera(
      canvas.width,
      canvas.height,
      levelData.width,
      levelData.height
    );
    this.level = new Level(levelData, this.renderer, null);
    
    // Initialize snowflakes
    this.snowflakes = [];
    for (let i = 0; i < this.SNOWFLAKE_COUNT; i++) {
      this.snowflakes.push(new Snowflake(levelData.width, levelData.height));
    }
    
    const playerStart = this.level.getPlayerStart();
    this.player = new Player(
      'player1',
      playerStart.x,
      playerStart.y,
      this.renderer,
      null
    );
    this.camera.setPosition(playerStart.x, playerStart.y);
  }

  async init(): Promise<void> {
    this.updateUI();
  }

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  stop(): void {
    this.isRunning = false;
  }

  private loop(currentTime: number): void {
    if (!this.isRunning) return;

    const deltaTime = currentTime - this.lastTime;
    this.lastTime = currentTime;
    
    if (!this.isPaused) {
      this.accumulator += deltaTime;
      while (this.accumulator >= this.TIMESTEP) {
        this.update(this.TIMESTEP);
        this.accumulator -= this.TIMESTEP;
      }
    }

    this.render();

    requestAnimationFrame((t) => this.loop(t));
  }

  private update(deltaTime: number): void {
    if (this.isComplete) return;

    const inputState = this.input.getState();
    this.player.handleInput(inputState);
    this.player.update(deltaTime);
    this.player.applyPhysics();
    this.level.update(deltaTime);
    
    const platforms = this.level.getPlatformBounds();
    this.player.handlePlatformCollision(platforms);
    this.clampPlayerToLevel();

    this.checkCollectibles();
    this.checkSealCollisions();
    this.checkIceCrystalCollection();
    this.checkGoalReached();
    
    // Update snowflakes
    const levelSize = this.level.getSize();
    for (const snowflake of this.snowflakes) {
      snowflake.update(deltaTime, levelSize.width, levelSize.height);
    }
    
    const playerCenter = this.player.getCenter();
    this.camera.follow(playerCenter.x, playerCenter.y);
    this.input.update();
  }

  private clampPlayerToLevel(): void {
    const levelSize = this.level.getSize();
    const bounds = this.player.getBounds();
    const velocity = this.player.getVelocity();
    
    let x = bounds.x;
    let y = bounds.y;
    let vx = velocity.x;
    let vy = velocity.y;
    
    if (x < 0) {
      x = 0;
      vx = 0;
    }
    if (x + bounds.width > levelSize.width) {
      x = levelSize.width - bounds.width;
      vx = 0;
    }
    if (y > levelSize.height) {
      this.resetPlayer();
      return;
    }
    
    this.player.setPosition(x, y);
    this.player.setVelocity(vx, vy);
  }

  private checkCollectibles(): void {
    const playerBounds = this.player.getBounds();
    const playerCenter = this.player.getCenter();
    
    // Check fish collection (including magnet effect)
    for (const fish of this.level.getFish()) {
      if (fish.isCollected()) continue;
      
      let shouldCollect = false;
      
      // Normal collection
      if (Physics.checkCollision(playerBounds, fish.getBounds())) {
        shouldCollect = true;
      }
      // Magnet collection
      else if (this.player.hasCoinMagnetActive()) {
        const fishCenter = { x: fish.getBounds().x + 16, y: fish.getBounds().y + 16 };
        const distance = Math.sqrt(Math.pow(playerCenter.x - fishCenter.x, 2) + Math.pow(playerCenter.y - fishCenter.y, 2));
        
        if (distance <= 150) { // Magnet range
          shouldCollect = true;
          // Pull fish towards player
          const pullSpeed = 0.3;
          const dx = playerCenter.x - fishCenter.x;
          const dy = playerCenter.y - fishCenter.y;
          fish.getPosition().x += dx * pullSpeed;
          fish.getPosition().y += dy * pullSpeed;
        }
      }
      
      if (shouldCollect) {
        fish.collect();
        this.score += fish.getPoints();
        this.updateUI();
      }
    }
    
    // Check rock collection (including magnet effect)
    for (const rock of this.level.getRocks()) {
      if (rock.isCollected()) continue;
      
      let shouldCollect = false;
      
      // Normal collection
      if (Physics.checkCollision(playerBounds, rock.getBounds())) {
        shouldCollect = true;
      }
      // Magnet collection
      else if (this.player.hasCoinMagnetActive()) {
        const rockCenter = { x: rock.getBounds().x + 16, y: rock.getBounds().y + 16 };
        const distance = Math.sqrt(Math.pow(playerCenter.x - rockCenter.x, 2) + Math.pow(playerCenter.y - rockCenter.y, 2));
        
        if (distance <= 150) { // Magnet range
          shouldCollect = true;
          // Pull rock towards player
          const pullSpeed = 0.3;
          const dx = playerCenter.x - rockCenter.x;
          const dy = playerCenter.y - rockCenter.y;
          rock.getPosition().x += dx * pullSpeed;
          rock.getPosition().y += dy * pullSpeed;
        }
      }
      
      if (shouldCollect) {
        rock.collect();
        this.score += rock.getPoints();
        this.updateUI();
      }
    }
  }

  private checkSealCollisions(): void {
    const playerBounds = this.player.getBounds();
    
    // Check seal collisions (dangerous!)
    for (const seal of this.level.getSeals()) {
      if (!seal.isDangerous()) continue;
      if (Physics.checkCollision(playerBounds, seal.getBounds())) {
        // Restart level when hit by seal (same as falling off)
        this.reset();
        console.log('Player eaten by seal! Restarting level...');
      }
    }
  }

  private checkIceCrystalCollection(): void {
    const playerBounds = this.player.getBounds();
    
    // Check grappling hook collection
    for (const hook of this.level.getGrapplingHooks()) {
      if (hook.isCollected()) continue;
      if (Physics.checkCollision(playerBounds, hook.getBounds())) {
        hook.collect();
        this.player.enableCoinMagnet();
        console.log('Grappling hook collected! Coin magnet enabled!');
        this.updateUI();
      }
    }
  }

  private checkGoalReached(): void {
    const goal = this.level.getGoal();
    if (!goal) return;
    if (Physics.checkCollision(this.player.getBounds(), goal.getBounds())) {
      this.completeLevel();
    }
  }

  private completeLevel(): void {
    if (this.isComplete) return;
    this.isComplete = true;
    
    // Bonus for collecting all fish (not all collectibles, just fish)
    if (this.level.getUncollectedFishCount() === 0) {
      this.score += 500;
    }
    
    this.updateUI();
    this.onLevelComplete?.();
  }

  private resetPlayer(): void {
    const start = this.level.getPlayerStart();
    this.player.reset(start.x, start.y);
    this.camera.setPosition(start.x, start.y);
  }

  private render(): void {
    const ctx = this.renderer.getContext();
    this.renderer.clear('#87CEEB');
    this.drawBackground(ctx);
    
    // Render snowflakes behind everything
    for (const snowflake of this.snowflakes) {
      snowflake.render(ctx, this.camera);
    }
    
    this.level.render(ctx, this.camera);
    this.player.render(ctx, this.camera);
    if (this.isComplete) {
      this.drawCompletionOverlay(ctx);
    }
  }

  private drawBackground(ctx: CanvasRenderingContext2D): void {
    const { width, height } = this.renderer.getSize();
    
    // Winter sky gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#B8E6F5'); // Light winter blue
    gradient.addColorStop(0.7, '#E0F2F7'); // Soft blue-white
    gradient.addColorStop(1, '#F0F8FF'); // Almost white at horizon
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    
    // Add moving clouds at the top
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    const offset = this.camera.getOffset();
    const clouds = [
      { x: 100, y: 50, w: 80, h: 30 },
      { x: 300, y: 80, w: 60, h: 25 },
      { x: 500, y: 40, w: 100, h: 35 },
      { x: 700, y: 90, w: 70, h: 28 },
      { x: 900, y: 60, w: 90, h: 32 },
    ];
    
    for (const cloud of clouds) {
      const parallaxX = cloud.x - offset.x * 0.3;
      const wrappedX = ((parallaxX % (width + cloud.w)) + width + cloud.w) % (width + cloud.w) - cloud.w;
      ctx.beginPath();
      ctx.ellipse(wrappedX + cloud.w / 2, cloud.y, cloud.w / 2, cloud.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // Add some distant snow mountains for depth
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    
    // Background mountains (parallax effect)
    const mountainOffset = offset.x * 0.2;
    ctx.beginPath();
    ctx.moveTo(0 - mountainOffset, height * 0.6);
    ctx.lineTo(200 - mountainOffset, height * 0.4);
    ctx.lineTo(400 - mountainOffset, height * 0.5);
    ctx.lineTo(600 - mountainOffset, height * 0.3);
    ctx.lineTo(800 - mountainOffset, height * 0.45);
    ctx.lineTo(1000 - mountainOffset, height * 0.35);
    ctx.lineTo(width, height * 0.6);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();
  }

  private drawCompletionOverlay(ctx: CanvasRenderingContext2D): void {
    const { width, height } = this.renderer.getSize();
    
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 0, width, height);
    
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 48px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Level Complete!', width / 2, height / 2 - 40);
    
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '24px sans-serif';
    ctx.fillText(`Score: ${this.score}`, width / 2, height / 2 + 20);
    
    ctx.font = '18px sans-serif';
    ctx.fillText('Press R to restart', width / 2, height / 2 + 60);
    ctx.textAlign = 'left';
  }

  private updateUI(): void {
    this.onScoreChange?.(this.score);
    this.onCoinsChange?.(
      this.level.getTotalFishCount() - this.level.getUncollectedFishCount() + 
      this.level.getTotalRockCount() - this.level.getUncollectedRockCount(),
      this.level.getTotalFishCount() + this.level.getTotalRockCount()
    );
  }

  setOnScoreChange(callback: (score: number) => void): void {
    this.onScoreChange = callback;
  }

  setOnCoinsChange(callback: (collected: number, total: number) => void): void {
    this.onCoinsChange = callback;
  }

  setOnLevelComplete(callback: () => void): void {
    this.onLevelComplete = callback;
  }

  reset(): void {
    this.score = 0;
    this.isComplete = false;
    this.level.reset();
    this.resetPlayer();
    this.updateUI();
  }

  setPaused(paused: boolean): void {
    this.isPaused = paused;
  }

  toggleDebug(): void {
    this.renderer.setDebugMode(!this.renderer.isDebugMode());
  }

  getState(): GameState {
    return {
      player: this.player.getPlayerState(),
      coins: this.level.getCoinStates(),
      score: this.score,
      isComplete: this.isComplete,
      levelId: this.level.getData().id,
    };
  }

  getInput(): Input {
    return this.input;
  }

  destroy(): void {
    this.stop();
    this.input.destroy();
  }
}
