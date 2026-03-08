import type { InputState } from '@/types';

/**
 * Keyboard input with "just pressed" detection for actions that trigger once per press.
 */
export class Input {
  private keys: Map<string, boolean> = new Map();
  private justPressed: Map<string, boolean> = new Map();
  private justReleased: Map<string, boolean> = new Map();

  constructor() {
    window.addEventListener('keydown', (e) => this.handleKeyDown(e));
    window.addEventListener('keyup', (e) => this.handleKeyUp(e));
    window.addEventListener('blur', () => this.clearAll());
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const key = e.code;
    if (this.isGameKey(key)) e.preventDefault();
    if (!this.keys.get(key)) this.justPressed.set(key, true);
    this.keys.set(key, true);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.set(e.code, false);
    this.justReleased.set(e.code, true);
  }

  private isGameKey(key: string): boolean {
    return [
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'Space',
      'Enter',
      'Slash',
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
      'KeyQ',
      'KeyE',
      'ShiftLeft',
      'ShiftRight',
    ].includes(key);
  }

  isPressed(key: string): boolean {
    return this.keys.get(key) === true;
  }

  isJustPressed(key: string): boolean {
    return this.justPressed.get(key) === true;
  }

  isJustReleased(key: string): boolean {
    return this.justReleased.get(key) === true;
  }

  update(): void {
    this.justPressed.clear();
    this.justReleased.clear();
  }

  clearAll(): void {
    this.keys.clear();
    this.justPressed.clear();
    this.justReleased.clear();
  }

  /** Returns current input state. */
  getState(): InputState {
    return {
      left: this.isPressed('ArrowLeft') || this.isPressed('KeyA'),
      right: this.isPressed('ArrowRight') || this.isPressed('KeyD'),
      jump: this.isPressed('Space') || this.isPressed('ArrowUp') || this.isPressed('KeyW'),
      jumpJustPressed: 
        this.isJustPressed('Space') || 
        this.isJustPressed('ArrowUp') || 
        this.isJustPressed('KeyW'),
      dash: this.isPressed('ShiftLeft') || this.isPressed('ShiftRight'),
      buySnowball: this.isJustPressed('KeyQ') || this.isJustPressed('Slash'),
      throwSnowball: this.isJustPressed('KeyE') || this.isJustPressed('Enter'),
    };
  }

  getPlayer1State(): InputState {
    return {
      left: this.isPressed('KeyA'),
      right: this.isPressed('KeyD'),
      jump: this.isPressed('KeyW') || this.isPressed('Space'),
      jumpJustPressed: this.isJustPressed('KeyW') || this.isJustPressed('Space'),
      dash: false,
      buySnowball: this.isJustPressed('KeyQ'),
      throwSnowball: this.isJustPressed('KeyE'),
    };
  }

  getPlayer2State(): InputState {
    return {
      left: this.isPressed('ArrowLeft'),
      right: this.isPressed('ArrowRight'),
      jump: this.isPressed('ArrowUp'),
      jumpJustPressed: this.isJustPressed('ArrowUp'),
      dash: false,
      buySnowball: this.isJustPressed('Slash'),
      throwSnowball: this.isJustPressed('Enter'),
    };
  }

  destroy(): void {
    window.removeEventListener('keydown', (e) => this.handleKeyDown(e));
    window.removeEventListener('keyup', (e) => this.handleKeyUp(e));
    window.removeEventListener('blur', () => this.clearAll());
  }
}
