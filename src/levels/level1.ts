import type { LevelData } from '@/types';

export const level1: LevelData = {
  id: 'level1',
  name: 'Penguin Winter Adventure',
  width: 3400,
  height: 600,
  
  playerStart: { x: 100, y: 450 },
  
  platforms: [
    { x: 0, y: 550, width: 400, height: 50 },
    { x: 500, y: 550, width: 300, height: 50 },
    { x: 900, y: 550, width: 200, height: 50 },
    { x: 1200, y: 550, width: 400, height: 50 },
    { x: 1800, y: 550, width: 600, height: 50 },
    { x: 420, y: 480, width: 100, height: 20 },
    { x: 200, y: 420, width: 120, height: 20 },
    { x: 380, y: 350, width: 100, height: 20 },
    { x: 550, y: 300, width: 120, height: 20 },
    { x: 750, y: 480, width: 80, height: 20 },
    { x: 850, y: 420, width: 80, height: 20 },
    { x: 950, y: 360, width: 80, height: 20 },
    { x: 1050, y: 280, width: 150, height: 20 },
    { x: 1250, y: 450, width: 100, height: 20 },
    { x: 1400, y: 380, width: 100, height: 20 },
    { x: 1550, y: 320, width: 100, height: 20 },
    { x: 1700, y: 400, width: 150, height: 20 },
    { x: 2100, y: 450, width: 200, height: 20 },
    { x: 2400, y: 550, width: 350, height: 50 },
    { x: 2850, y: 550, width: 550, height: 50 },
    { x: 2450, y: 470, width: 120, height: 20 },
    { x: 2620, y: 390, width: 120, height: 20 },
    { x: 2800, y: 320, width: 140, height: 20 },
    { x: 3000, y: 430, width: 120, height: 20 },
    { x: 3170, y: 360, width: 140, height: 20 },
  ],
  
  coins: [
    // Fish on highest platforms (hard to reach)
    { x: 1100, y: 230 }, // Fish on platform at y=280 (highest)
    { x: 1150, y: 230 }, // Fish on platform at y=280 (highest)
    { x: 600, y: 250 },  // Fish on platform at y=300 (second highest)
    { x: 1600, y: 270 }, // Fish on platform at y=320 (third highest)
    
    // Rocks on all other platforms (easier to collect)
    { x: 150, y: 500 },
    { x: 200, y: 500 },
    { x: 250, y: 500 },
    { x: 450, y: 430 },
    { x: 240, y: 370 },
    { x: 410, y: 300 },
    { x: 550, y: 500 },
    { x: 620, y: 500 },
    { x: 690, y: 500 },
    { x: 780, y: 430 },
    { x: 880, y: 370 },
    { x: 980, y: 310 },
    { x: 1290, y: 400 },
    { x: 1440, y: 330 },
    { x: 1900, y: 500 },
    { x: 1960, y: 500 },
    { x: 2020, y: 500 },
    { x: 2150, y: 400 },
    { x: 2200, y: 400 },
    { x: 2470, y: 420 },
    { x: 2520, y: 420 },
    { x: 2650, y: 340 },
    { x: 2870, y: 270 },
    { x: 2920, y: 270 },
    { x: 3020, y: 380 },
    { x: 3070, y: 380 },
    { x: 3200, y: 310 },
    { x: 3260, y: 310 },
    { x: 3320, y: 500 },
    ],
  
  seals: [
    // Seals in water areas between platforms
    { x: 300, y: 540 },  // Between first and second platform
    { x: 800, y: 540 },  // Between second and third platform
    { x: 1100, y: 540 }, // Between third and fourth platform
    { x: 1600, y: 540 }, // Between fourth and fifth platform
    { x: 2350, y: 540 }, // New extended section
    { x: 2780, y: 540 }, // New extended section
    ],
  
  grapplingHooks: [
    // Grappling hooks on platforms to enable coin magnet
    { x: 350, y: 430 },  // On mid platform
    { x: 700, y: 270 },  // On high platform
    { x: 1300, y: 400 }, // On mid platform
    { x: 1750, y: 350 }, // On high platform
    { x: 2680, y: 340 }, // Extended section
    { x: 3210, y: 310 }, // Extended section
  ],
  
  goal: { x: 3260, y: 500 },
};

export function getAllLevels(): LevelData[] {
  return [level1];
}

export function getLevelById(id: string): LevelData | undefined {
  return getAllLevels().find(level => level.id === id);
}
