# Platformer Take-Home Assignment

Welcome to the Treehouse take-home assignment! We hope that this is the most
fun take-home assignment, or interview in general, that you get to do :)

This starter codebase contains the code for a playable platformer game, where
you run and jump your way through a level and collect coins on your way to the
goal flag. Your assignment is to:

1. **Apply a theme** of your choice to make the game your own. Right now it's a
   vanilla platformer design, but you should reskin the game to a theme of your
   choice. For example, you can make it a winter-themed world where you're
   collecting hot chocolate instead of coins.
2. **Introduce a new mechanic** that fits with the theme you've selected. Some
   examples of mechanics could be adding a powerup such as Mario-style fire
   flower that lets you shoot fireballs after collecting, tools like a grappling
   hook to climb higher, portals that let you teleport between different parts
   of the level, opponents that shoot projectiles at you. Think outside of the
   box here!
2. **Add multiplayer support** and deploy it so we can play together during the
   follow-up call. You'll want to think carefully and do some research before
   you send off an agent for this. We want to see how you thought through the
   different tradeoffs and approaches for how multiplayer is implemented.

## Getting Started

```bash
npm install
npm run dev
```

This starts a development server at `http://localhost:3000`.

## Controls

| Key | Action |
|-----|--------|
| Arrow Keys / WASD | Move left/right |
| Space / W / Up | Jump |
| R | Restart level |
| F3 | Toggle debug mode |
| Escape | Pause |

## Project Structure

```
game-takehome/
├── src/
│   ├── engine/               # Reusable game engine components
│   │   ├── Entity.ts         # Base entity class
│   │   ├── Physics.ts        # Collision detection & resolution
│   │   ├── Renderer.ts       # Canvas rendering utilities
│   │   ├── SpriteSheet.ts    # Sprite animation system
│   │   └── Assets.ts         # Asset loading
│   ├── game/                 # Game-specific code
│   │   ├── Game.ts           # Main game loop & orchestration
│   │   ├── Player.ts         # Player entity with controls
│   │   ├── Platform.ts       # Static platform entity
│   │   ├── Coin.ts           # Collectible coin entity
│   │   ├── Goal.ts           # Level completion goal
│   │   ├── Level.ts          # Level management
│   │   ├── Camera.ts         # Viewport following
│   │   └── Input.ts          # Keyboard input handling
│   ├── levels/
│   │   └── level1.ts         # Level data
│   ├── types/
│   │   └── index.ts          # TypeScript type definitions
│   └── main.ts               # Entry point
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Key Patterns

### Fixed Timestep Game Loop

The game uses a fixed timestep (60 FPS) for physics updates:

```typescript
while (this.accumulator >= this.TIMESTEP) {
  this.update(this.TIMESTEP);
  this.accumulator -= this.TIMESTEP;
}
```

### Serializable State

Game state is designed to be serializable:

```typescript
interface GameState {
  player: PlayerState;
  coins: CoinState[];
  score: number;
  isComplete: boolean;
  levelId: string;
}
```

### Input Abstraction

Input is captured as a state object rather than directly affecting the player:

```typescript
interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  jumpJustPressed: boolean;
}
```

## FAQ

### Theming

**What counts as "enough" theming?**

We want to see that you've made the game feel like your own. At minimum, change
the visual style and collectibles to match your theme. Don't worry about making
it super pretty and visually polished, as long as the theme is clear and the
game doesn't look broken that's great.

**Do I need to create my own art assets?**

No. You should probably use AI for this.

**Should I redesign the level?**

As you can probably tell, the starter level is AI generated. AI is pretty good
at generating levels in this format, feel free to play with that especially if
you want to make the game longer or if it's part of your mechanic.

### New Mechanic

**How complex should the mechanic be?**

You don't need to rebuild every aspect of Super Mario Brothers, but use the 
mechanic as a way of making the game fun and showing off your creativity
and engineering skills. Some cool examples are adding moving platforms, 
(potentially moving) hazards, shortcuts, powerups, opponents, and PvP.

**Can I modify the existing player movement?**

Yes. The starter code is a starting point, not a constraint. Change anything
that serves your vision.

### Multiplayer

**What type of multiplayer should I build?**

It should be a "competitive" 2-player multiplayer game where we can play against
you live. The players should play in the same map, with actions from each player
being synchronized on the other player's screens. There should be a goal and 
win condition. It's up to you whether it should be a "race" or a "score" win 
condition, or some combination of the two...

**Do I need to build an authoritative server?**

Not necessarily. There are tradeoffs between different architectures
(peer-to-peer, client-authoritative, server-authoritative). We want to see that
you understand these tradeoffs and made a deliberate choice. Be prepared to
discuss your approach. 

**How should I handle latency and synchronization?**

This is part of the challenge. Research techniques like client-side prediction,
interpolation, and state reconciliation. You don't need to implement
everything—pick the techniques that matter most for your game and explain your
reasoning.

### Deliverables

**What should I submit?**

Please send us the following:

1. **Your code** — a link to a private GitHub repo (add `@dhruvik7` and
   `@hsheth2` as collaborators) or a zip file with your complete solution.
2. **A deployed link** — a URL where we can play the game. We'll use this to
   play together during the follow-up call.
3. **A short writeup** (in a `WRITEUP.md` file in your repo or a separate doc)
   covering:
   - The theme you chose and why
   - What mechanic you added and how it works
   - Your multiplayer architecture — what approach you chose, what tradeoffs
     you considered, and why you made the decisions you did
   - Anything you'd improve or do differently with more time

The writeup doesn't need to be long — a few paragraphs is great. We're
looking for clear thinking and good communication, not a dissertation.

### General

**How long should this take?**

We expect this assignment to take approximately 3-4 hours.

**Can I use external libraries?**

Yes, you're free to use any libraries or frameworks that help you build your
solution.

**Can I use AI?**

Absolutely. You would disadvantage yourself if you didn't.

**Where should I deploy my game?**

Anywhere that gives us a URL we can visit. Common choices include Vercel,
Fly.io, Railway, Render, or Heroku. Free tier works!

**What if I have questions?**

Please reach out to us if you have any questions about the assignment, technical
issues with the starter code, or anything else. We're happy to help!
