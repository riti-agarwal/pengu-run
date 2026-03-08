import { Renderer } from '@/engine/Renderer';
import { Physics } from '@/engine/Physics';
import { Player } from './Player';
import { Level } from './Level';
import { Camera } from './Camera';
import { Input } from './Input';
import { Snowflake } from './Snowflake';
import type { InputState, LevelData, PlayerId, VersusGameState } from '@/types';

export class VersusGame {
  private renderer: Renderer;
  private level: Level;
  private input: Input;
  private players: Record<PlayerId, Player>;
  private cameras: Record<PlayerId, Camera>;
  private scores: Record<PlayerId, number> = { player1: 0, player2: 0 };
  private isPaused: boolean = false;
  private isFinished: boolean = false;
  private winnerId: PlayerId | null = null;
  private snowflakes: Snowflake[] = [];
  private readonly SNOWFLAKE_COUNT = 50;
  private readonly TIMESTEP = 1000 / 60;
  private readonly SNOWBALL_COST = 200;
  private readonly SNOWBALL_RANGE = 700;
  private readonly SNOWBALL_FREEZE_MS = 900;
  private accumulator: number = 0;
  private lastTime: number = 0;
  private isRunning: boolean = false;
  private playerStart: { x: number; y: number };
  private viewportWidth: number;
  private viewportHeight: number;

  constructor(canvas: HTMLCanvasElement, levelData: LevelData) {
    this.renderer = new Renderer(canvas);
    this.input = new Input();
    this.level = new Level(levelData, this.renderer, null);
    this.viewportWidth = canvas.width;
    this.viewportHeight = Math.floor(canvas.height / 2);
    const levelStart = this.level.getPlayerStart();
    this.playerStart = {
      x: Math.max(16, Math.min(levelStart.x, 48)),
      y: levelStart.y,
    };

    this.players = {
      player1: new Player('player1', this.playerStart.x, this.playerStart.y, this.renderer, null),
      player2: new Player('player2', this.playerStart.x, this.playerStart.y, this.renderer, null),
    };

    this.cameras = {
      player1: new Camera(this.viewportWidth, this.viewportHeight, levelData.width, levelData.height),
      player2: new Camera(this.viewportWidth, this.viewportHeight, levelData.width, levelData.height),
    };

    this.cameras.player1.setPosition(this.playerStart.x, this.playerStart.y);
    this.cameras.player2.setPosition(this.playerStart.x, this.playerStart.y);

    for (let i = 0; i < this.SNOWFLAKE_COUNT; i++) {
      this.snowflakes.push(new Snowflake(levelData.width, levelData.height));
    }
  }

  async init(): Promise<void> {}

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
    if (this.isFinished) return;

    const inputStates: Record<PlayerId, InputState> = {
      player1: this.input.getPlayer1State(),
      player2: this.input.getPlayer2State(),
    };

    this.level.update(deltaTime);

    this.updatePlayer('player1', inputStates.player1);
    this.updatePlayer('player2', inputStates.player2);

    this.checkCollectibles('player1');
    this.checkCollectibles('player2');
    this.checkGrapplingHooks('player1');
    this.checkGrapplingHooks('player2');
    this.handleSnowballActions('player1', 'player2', inputStates.player1);
    this.handleSnowballActions('player2', 'player1', inputStates.player2);
    this.checkSealCollisions('player1');
    this.checkSealCollisions('player2');
    this.checkGoalReached('player1');
    this.checkGoalReached('player2');

    const levelSize = this.level.getSize();
    for (const snowflake of this.snowflakes) {
      snowflake.update(deltaTime, levelSize.width, levelSize.height);
    }

    this.cameras.player1.follow(this.players.player1.getCenter().x, this.players.player1.getCenter().y);
    this.cameras.player2.follow(this.players.player2.getCenter().x, this.players.player2.getCenter().y);
    this.input.update();
  }

  private updatePlayer(playerId: PlayerId, inputState: InputState): void {
    const player = this.players[playerId];
    player.handleInput(inputState);
    player.update(this.TIMESTEP);
    player.applyPhysics();
    player.handlePlatformCollision(this.level.getPlatformBounds());
    this.clampPlayerToLevel(playerId);
  }

  private clampPlayerToLevel(playerId: PlayerId): void {
    const player = this.players[playerId];
    const levelSize = this.level.getSize();
    const bounds = player.getBounds();
    const velocity = player.getVelocity();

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
      this.resetPlayer(playerId);
      return;
    }

    player.setPosition(x, y);
    player.setVelocity(vx, vy);
  }

  private checkCollectibles(playerId: PlayerId): void {
    const player = this.players[playerId];
    const playerBounds = player.getBounds();
    const playerCenter = player.getCenter();

    for (const fish of this.level.getFish()) {
      if (fish.isCollected(playerId)) continue;
      let shouldCollect = false;
      if (Physics.checkCollision(playerBounds, fish.getBounds())) {
        shouldCollect = true;
      } else if (player.hasCoinMagnetActive()) {
        const fishCenter = { x: fish.getBounds().x + 16, y: fish.getBounds().y + 8 };
        const distance = Math.hypot(playerCenter.x - fishCenter.x, playerCenter.y - fishCenter.y);
        if (distance <= 150) {
          shouldCollect = true;
        }
      }
      if (shouldCollect) {
        fish.collect(playerId);
        this.scores[playerId] += fish.getPoints();
      }
    }

    for (const rock of this.level.getRocks()) {
      if (rock.isCollected(playerId)) continue;
      let shouldCollect = false;
      if (Physics.checkCollision(playerBounds, rock.getBounds())) {
        shouldCollect = true;
      } else if (player.hasCoinMagnetActive()) {
        const rockCenter = { x: rock.getBounds().x + 10, y: rock.getBounds().y + 10 };
        const distance = Math.hypot(playerCenter.x - rockCenter.x, playerCenter.y - rockCenter.y);
        if (distance <= 150) {
          shouldCollect = true;
        }
      }
      if (shouldCollect) {
        rock.collect(playerId);
        this.scores[playerId] += rock.getPoints();
      }
    }
  }

  private checkGrapplingHooks(playerId: PlayerId): void {
    const player = this.players[playerId];
    const playerBounds = player.getBounds();
    for (const hook of this.level.getGrapplingHooks()) {
      if (hook.isCollected(playerId)) continue;
      if (Physics.checkCollision(playerBounds, hook.getBounds())) {
        hook.collect(playerId);
        player.enableCoinMagnet();
      }
    }
  }

  private handleSnowballActions(attackerId: PlayerId, targetId: PlayerId, inputState: InputState): void {
    const attacker = this.players[attackerId];
    const target = this.players[targetId];

    if (inputState.buySnowball && attacker.canBuySnowball(this.scores[attackerId], this.SNOWBALL_COST)) {
      if (attacker.addSnowball()) {
        this.scores[attackerId] -= this.SNOWBALL_COST;
      }
    }

    if (!inputState.throwSnowball || !attacker.hasSnowball()) return;

    const distance = Math.hypot(
      attacker.getCenter().x - target.getCenter().x,
      attacker.getCenter().y - target.getCenter().y
    );

    if (distance > this.SNOWBALL_RANGE) return;
    if (!attacker.consumeSnowball()) return;
    target.freeze(this.SNOWBALL_FREEZE_MS);
  }

  private checkSealCollisions(playerId: PlayerId): void {
    const player = this.players[playerId];
    const playerBounds = player.getBounds();
    for (const seal of this.level.getSeals()) {
      if (!seal.isDangerous()) continue;
      if (Physics.checkCollision(playerBounds, seal.getBounds())) {
        this.resetPlayer(playerId);
      }
    }
  }

  private checkGoalReached(playerId: PlayerId): void {
    const goal = this.level.getGoal();
    if (!goal) return;
    if (Physics.checkCollision(this.players[playerId].getBounds(), goal.getBounds())) {
      this.isFinished = true;
      this.winnerId = playerId;
    }
  }

  private resetPlayer(playerId: PlayerId): void {
    this.players[playerId].reset(this.playerStart.x, this.playerStart.y);
    this.cameras[playerId].setPosition(this.playerStart.x, this.playerStart.y);
  }

  private render(): void {
    const ctx = this.renderer.getContext();
    const { width, height } = this.renderer.getSize();
    this.renderer.clear('#87CEEB');

    this.renderViewport('player1', 0, 0, width, this.viewportHeight);
    this.renderViewport('player2', 0, this.viewportHeight, width, height - this.viewportHeight);

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, this.viewportHeight);
    ctx.lineTo(width, this.viewportHeight);
    ctx.stroke();
    ctx.restore();

    if (this.isFinished) {
      this.drawFinishOverlay(ctx, width, height);
    }
  }

  private renderViewport(playerId: PlayerId, x: number, y: number, width: number, height: number): void {
    const ctx = this.renderer.getContext();
    const camera = this.cameras[playerId];
    const player = this.players[playerId];

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, width, height);
    ctx.clip();
    ctx.translate(x, y);

    this.drawBackground(ctx, camera, width, height);
    for (const snowflake of this.snowflakes) {
      snowflake.render(ctx, camera);
    }
    this.level.renderForPlayer(ctx, camera, playerId);
    player.render(ctx, camera);
    this.drawHud(ctx, playerId, width);

    ctx.restore();
  }

  private drawBackground(ctx: CanvasRenderingContext2D, camera: Camera, width: number, height: number): void {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#B8E6F5');
    gradient.addColorStop(0.7, '#E0F2F7');
    gradient.addColorStop(1, '#F0F8FF');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    const offset = camera.getOffset();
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

    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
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

  private drawHud(ctx: CanvasRenderingContext2D, playerId: PlayerId, width: number): void {
    const player = this.players[playerId];
    const distance = Math.max(0, Math.round(player.getBounds().x - this.playerStart.x));
    const score = this.scores[playerId];
    const snowballs = player.getSnowballCount();

    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(width - 220, 12, 208, 72);
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`Score: ${score}`, width - 20, 34);
    ctx.fillText(`Distance: ${distance}`, width - 20, 56);
    ctx.fillText(`Snowball: ${snowballs}`, width - 20, 78);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  private drawFinishOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    const winnerId = this.winnerId;
    if (!winnerId) return;
    const winnerLabel = winnerId === 'player1' ? 'Player 1' : 'Player 2';
    const winnerScore = this.scores[winnerId];
    const loserId: PlayerId = winnerId === 'player1' ? 'player2' : 'player1';
    const loserScore = this.scores[loserId];

    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 36px sans-serif';
    ctx.fillText(`${winnerLabel} reached the igloo!`, width / 2, height / 2 - 30);
    ctx.font = '24px sans-serif';
    ctx.fillText(`${winnerLabel}: ${winnerScore} pts`, width / 2, height / 2 + 10);
    ctx.fillText(`${loserId === 'player1' ? 'Player 1' : 'Player 2'}: ${loserScore} pts`, width / 2, height / 2 + 44);
    ctx.font = '18px sans-serif';
    ctx.fillText('Press R to restart', width / 2, height / 2 + 82);
    ctx.restore();
  }

  reset(): void {
    this.scores = { player1: 0, player2: 0 };
    this.isFinished = false;
    this.winnerId = null;
    this.level.reset();
    this.resetPlayer('player1');
    this.resetPlayer('player2');
  }

  setPaused(paused: boolean): void {
    this.isPaused = paused;
  }

  toggleDebug(): void {
    this.renderer.setDebugMode(!this.renderer.isDebugMode());
  }

  getState(): VersusGameState {
    return {
      players: [
        {
          id: 'player1',
          player: this.players.player1.getPlayerState(),
          score: this.scores.player1,
          snowballs: this.players.player1.getSnowballCount(),
          frozenTimer: this.players.player1.getFrozenTimer(),
          distanceFromStart: Math.max(0, Math.round(this.players.player1.getBounds().x - this.playerStart.x)),
        },
        {
          id: 'player2',
          player: this.players.player2.getPlayerState(),
          score: this.scores.player2,
          snowballs: this.players.player2.getSnowballCount(),
          frozenTimer: this.players.player2.getFrozenTimer(),
          distanceFromStart: Math.max(0, Math.round(this.players.player2.getBounds().x - this.playerStart.x)),
        },
      ],
      coins: this.level.getCoinStates(),
      roundTimeRemaining: 0,
      isPaused: this.isPaused,
      levelId: this.level.getData().id,
    };
  }

  destroy(): void {
    this.stop();
    this.input.destroy();
  }
}
