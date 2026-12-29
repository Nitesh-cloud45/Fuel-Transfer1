/**
 * Five-level campaign definitions for Fuel Transfer.
 * Levels 4 and 5 feature dual rescue missions (2 receiving spacecraft).
 * Fuel reserves intentionally exceed target requirements for fair balancing.
 */
export const LEVELS = [
  {
    id: 1,
    name: 'Orbital Drift',
    subtitle: 'Learn to dock and transfer fuel.',
    playerStart: { x: 210, y: 360 },
    playerFuel: 1.0,
    transferRate: 0.28,
    receivers: [
      { x: 1030, y: 360, startingFuel: 0.2 },
    ],
    obstacles: [
      { type: 'asteroid', x: 560, y: 190, radius: 34, rotationSpeed: 0.18 },
      { type: 'asteroid', x: 640, y: 540, radius: 38, rotationSpeed: -0.14 },
    ],
  },
  {
    id: 2,
    name: 'Debris Corridor',
    subtitle: 'Navigate static wreckage carefully.',
    playerStart: { x: 190, y: 360 },
    playerFuel: 1.0,
    transferRate: 0.27,
    receivers: [
      { x: 1050, y: 360, startingFuel: 0.15 },
    ],
    obstacles: [
      { type: 'asteroid', x: 450, y: 200, radius: 36, rotationSpeed: 0.2 },
      { type: 'debris', x: 560, y: 500, radius: 32, rotationSpeed: 0.12 },
      { type: 'asteroid', x: 740, y: 170, radius: 34, rotationSpeed: -0.18 },
      { type: 'debris', x: 780, y: 520, radius: 30, rotationSpeed: -0.15 },
    ],
  },
  {
    id: 3,
    name: 'Patrol Zone',
    subtitle: 'Time your approach past moving hazards.',
    playerStart: { x: 180, y: 360 },
    playerFuel: 1.0,
    transferRate: 0.26,
    receivers: [
      { x: 1050, y: 360, startingFuel: 0.15 },
    ],
    obstacles: [
      { type: 'asteroid', x: 440, y: 170, radius: 34, rotationSpeed: 0.22 },
      { type: 'debris', x: 520, y: 540, radius: 30, rotationSpeed: 0.14 },
      {
        type: 'moving_asteroid',
        x: 620,
        y: 360,
        radius: 28,
        patrolRange: 160,
        patrolAxis: 'y',
        rotationSpeed: 0.55,
      },
      {
        type: 'drone',
        x: 820,
        y: 360,
        radius: 22,
        patrolRange: 180,
        patrolAxis: 'y',
        rotationSpeed: 0.9,
      },
    ],
  },
  {
    id: 4,
    name: 'Dual Rescue',
    subtitle: 'Refuel both stranded spacecraft.',
    playerStart: { x: 170, y: 360 },
    playerFuel: 1.85,
    transferRate: 0.28,
    receivers: [
      { x: 1050, y: 200, startingFuel: 0.25 },
      { x: 1050, y: 520, startingFuel: 0.25 },
    ],
    obstacles: [
      { type: 'asteroid', x: 440, y: 360, radius: 36, rotationSpeed: 0.18 },
      { type: 'debris', x: 640, y: 180, radius: 28, rotationSpeed: -0.14 },
      { type: 'debris', x: 640, y: 540, radius: 28, rotationSpeed: 0.16 },
      {
        type: 'moving_asteroid',
        x: 780,
        y: 360,
        radius: 26,
        patrolRange: 145,
        patrolAxis: 'y',
        rotationSpeed: 0.65,
      },
    ],
  },
  {
    id: 5,
    name: 'Deep Space Crisis',
    subtitle: 'Final dual rescue under heavy patrol.',
    playerStart: { x: 160, y: 360 },
    playerFuel: 1.9,
    transferRate: 0.3,
    receivers: [
      { x: 1060, y: 185, startingFuel: 0.2 },
      { x: 1060, y: 535, startingFuel: 0.2 },
    ],
    obstacles: [
      { type: 'debris', x: 420, y: 220, radius: 28, rotationSpeed: 0.2 },
      { type: 'debris', x: 420, y: 500, radius: 28, rotationSpeed: -0.2 },
      {
        type: 'moving_asteroid',
        x: 590,
        y: 360,
        radius: 30,
        patrolRange: 180,
        patrolAxis: 'y',
        rotationSpeed: 0.7,
      },
      {
        type: 'drone',
        x: 740,
        y: 260,
        radius: 22,
        patrolRange: 120,
        patrolAxis: 'y',
        rotationSpeed: 1.1,
      },
      {
        type: 'drone',
        x: 840,
        y: 470,
        radius: 22,
        patrolRange: 120,
        patrolAxis: 'y',
        rotationSpeed: -1.1,
      },
    ],
  },
];
