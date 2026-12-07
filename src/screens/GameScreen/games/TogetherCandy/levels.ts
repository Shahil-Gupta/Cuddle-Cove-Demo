// Level and task settings for Together Candy

import { TaskKind } from './types';

/**
 * Master switch: true = active co-op tasks & split boards enabled.
 */
export const config = { tasksEnabled: true };

export interface TaskDef {
  kind: TaskKind;
  title: string;
  target: number;
  /** 0 = Player 1 solo, 1 = Player 2 solo, 2 = Together */
  assignee: 0 | 1 | 2;
  /** Split board into 2 halves (cols 0-3 and 4-7) while the task runs */
  split: boolean;
  /** Time limit in seconds (null = untimed) */
  limitSec: number | null;
  /** Triggered automatically when team score reaches this threshold */
  atScore: number;
  /** Optional ice layers (1 or 2) */
  iceLayers?: number;
  /** Optional target color index (0-5) */
  targetColor?: number;
}

export interface LevelDef {
  title: string;
  roundNumber: number;
  /** Score needed to win the round and celebrate in the Lobby */
  target: number;
  /** Seconds of free play before auto-starting the next pending task */
  idleSec: number;
  tasks: TaskDef[];
}

export const LEVELS: LevelDef[] = [
  // -------------------------------------------------------------------------
  // ROUND 1: Warm-up Missions
  // -------------------------------------------------------------------------
  {
    title: 'Round 1 · Warm-up Missions',
    roundNumber: 1,
    target: 2500,
    idleSec: 60,
    tasks: [
      {
        kind: 'booms',
        title: 'Candy Boom: Make 3 Candy Booms',
        target: 3,
        assignee: 2,
        split: false,
        limitSec: 60,
        atScore: 200,
      },
      {
        kind: 'wrapped',
        title: 'Chocolate Rush: Make 4 Wrapped Candies (L/T Shape)',
        target: 4,
        assignee: 2,
        split: false,
        limitSec: 120,
        atScore: 600,
      },
      {
        kind: 'color_clear',
        title: 'Color Explosion: Clear 30 Candies of One Color',
        target: 30,
        assignee: 2,
        split: false,
        limitSec: 60,
        atScore: 1100,
      },
      {
        kind: 'combos',
        title: 'Double Trouble: Create 2 Special Candy Combos',
        target: 2,
        assignee: 2,
        split: false,
        limitSec: 60,
        atScore: 1700,
      },
    ],
  },

  // -------------------------------------------------------------------------
  // ROUND 2: Combo Missions
  // -------------------------------------------------------------------------
  {
    title: 'Round 2 · Combo Missions',
    roundNumber: 2,
    target: 5000,
    idleSec: 50,
    tasks: [
      {
        kind: 'booms',
        title: 'Striped Attack: Create 5 Striped Candies',
        target: 5,
        assignee: 2,
        split: false,
        limitSec: 60,
        atScore: 500,
      },
      {
        kind: 'wrapped',
        title: 'Wrapped Madness: Create 4 Wrapped Candies',
        target: 4,
        assignee: 2,
        split: false,
        limitSec: 60,
        atScore: 1200,
      },
      {
        kind: 'combos',
        title: 'Sweet Combo: Combine a Striped + Wrapped Candy',
        target: 1,
        assignee: 2,
        split: false,
        limitSec: 60,
        atScore: 2000,
      },
      {
        kind: 'bigbooms',
        title: 'Color Bomb: Create 2 Color Bombs',
        target: 2,
        assignee: 2,
        split: false,
        limitSec: 120,
        atScore: 3000,
      },
      {
        kind: 'combos',
        title: 'Mega Blast: Combine Color Bomb + Striped Candy',
        target: 1,
        assignee: 2,
        split: false,
        limitSec: 120,
        atScore: 4000,
      },
    ],
  },

  // -------------------------------------------------------------------------
  // ROUND 3: Teamwork Missions
  // -------------------------------------------------------------------------
  {
    title: 'Round 3 · Teamwork Missions',
    roundNumber: 3,
    target: 8000,
    idleSec: 45,
    tasks: [
      {
        kind: 'specials',
        title: 'Candy Factory: Create 8 Special Candies Together',
        target: 8,
        assignee: 2,
        split: false,
        limitSec: 120,
        atScore: 1000,
      },
      {
        kind: 'ice',
        title: 'Chocolate Hunter: Clear 12 Chocolate Blocks (Split Board!)',
        target: 12,
        assignee: 2,
        split: true,
        limitSec: 60,
        atScore: 2500,
        iceLayers: 1,
      },
      {
        kind: 'cascades',
        title: 'Chain Reaction: Trigger 3 Cascades in One Move',
        target: 3,
        assignee: 2,
        split: false,
        limitSec: 60,
        atScore: 4000,
      },
      {
        kind: 'both_specials',
        title: 'Sweet Partnership: Both Players Create a Special Candy',
        target: 2,
        assignee: 2,
        split: true,
        limitSec: 60,
        atScore: 5500,
      },
      {
        kind: 'activations',
        title: 'Explosion Party: Trigger 5 Special Candy Explosions',
        target: 5,
        assignee: 2,
        split: false,
        limitSec: 120,
        atScore: 6800,
      },
    ],
  },

  // -------------------------------------------------------------------------
  // ROUND 4: Hard / Boss Missions
  // -------------------------------------------------------------------------
  {
    title: 'Round 4 · Final Showdown',
    roundNumber: 4,
    target: 12000,
    idleSec: 40,
    tasks: [
      {
        kind: 'bigbooms',
        title: 'Color Master: Create 3 Color Bombs',
        target: 3,
        assignee: 2,
        split: false,
        limitSec: 120,
        atScore: 1500,
      },
      {
        kind: 'ice',
        title: 'Chocolate Nightmare: Clear 20 Double Chocolate Blocks',
        target: 20,
        assignee: 2,
        split: true,
        limitSec: 120,
        atScore: 3500,
        iceLayers: 2,
      },
      {
        kind: 'combos',
        title: 'Ultimate Combo: Combine 2 Color Bombs Together!',
        target: 1,
        assignee: 2,
        split: false,
        limitSec: 120,
        atScore: 6000,
      },
      {
        kind: 'activations',
        title: 'Candy Storm: Trigger 10 Special Candy Activations',
        target: 10,
        assignee: 2,
        split: false,
        limitSec: 120,
        atScore: 8500,
      },
      {
        kind: 'combos',
        title: 'Final Showdown: Execute 3 Super Combos Together!',
        target: 3,
        assignee: 2,
        split: false,
        limitSec: 180,
        atScore: 10500,
      },
    ],
  },
];
