import { parse } from 'yaml';

export type Effect = { e: 'add' | 'more' | 'less'; why?: string };
export type Initiative = { id: string; name: string; short: string; role: string; text: string; hinge?: boolean };
export type Trait = {
  id: string;
  kind: 'strength' | 'drawback';
  today: boolean;
  name: string;
  short: string;
  text: string;
};
export type Item = {
  id: string;
  name: string;
  short: string;
  summary: string;
  initiative: string;
  why: string;
  issue?: number;
  release?: string;
  effects: Record<string, Effect>;
};
export type Milestone = {
  id: string;
  order: number;
  name: string;
  outcome: string;
  items: string[];
  milestone?: number;
  release?: string;
};
export type Vision = { initiatives: Initiative[]; traits: Trait[]; items: Item[]; milestones: Milestone[] };

const RELEASE = /^v\d+\.\d+\.\d+$/;
const FROM_TO = /^From (.+?) to (.+)$/;
const EFFECTS = ['add', 'more', 'less'];

export function splitName(name: string): { from: string; to: string } | null {
  const match = FROM_TO.exec(name);
  return match ? { from: match[1], to: match[2] } : null;
}

function duplicates(ids: string[]): string[] {
  return ids.filter((id, i) => ids.indexOf(id) !== i);
}

function checkInitiatives(list: Initiative[], problems: string[]): void {
  for (const id of duplicates(list.map((i) => i.id))) problems.push(`duplicate initiative id: ${id}`);
  for (const initiative of list) {
    if (!splitName(initiative.name)) problems.push(`initiative ${initiative.id}: name must read "From X to Y"`);
  }
  if (list.filter((i) => i.hinge).length !== 1) problems.push('exactly one initiative must be the hinge');
}

function checkItem(item: Item, initiatives: Set<string>, traits: Set<string>, problems: string[]): void {
  if (!initiatives.has(item.initiative)) problems.push(`item ${item.id}: unknown initiative ${item.initiative}`);
  if (item.issue !== undefined && item.release !== undefined)
    problems.push(`item ${item.id}: names both an issue and a release`);
  if (item.issue !== undefined && !Number.isInteger(item.issue))
    problems.push(`item ${item.id}: issue must be a number`);
  if (item.release !== undefined && !RELEASE.test(item.release))
    problems.push(`item ${item.id}: release ${item.release} is not a vX.Y.Z tag`);
  for (const [trait, effect] of Object.entries(item.effects ?? {})) {
    if (!traits.has(trait)) problems.push(`item ${item.id}: unknown trait ${trait}`);
    if (!EFFECTS.includes(effect?.e)) problems.push(`item ${item.id}: effect on ${trait} must be add, more or less`);
  }
}

function checkMilestone(milestone: Milestone, items: Set<string>, problems: string[]): void {
  for (const id of milestone.items) if (!items.has(id)) problems.push(`milestone ${milestone.id}: unknown item ${id}`);
  if ((milestone.milestone === undefined) === (milestone.release === undefined))
    problems.push(`milestone ${milestone.id}: needs exactly one of milestone or release`);
  if (milestone.release !== undefined && !RELEASE.test(milestone.release))
    problems.push(`milestone ${milestone.id}: release ${milestone.release} is not a vX.Y.Z tag`);
}

export function parseVision(text: string): Vision {
  const vision = parse(text) as Vision;
  const problems: string[] = [];
  for (const key of ['initiatives', 'traits', 'items', 'milestones'] as const) {
    if (!Array.isArray(vision?.[key])) problems.push(`${key} must be a list`);
  }
  if (problems.length) throw new Error(problems.join('\n'));
  checkInitiatives(vision.initiatives, problems);
  const initiatives = new Set(vision.initiatives.map((i) => i.id));
  const traits = new Set(vision.traits.map((t) => t.id));
  const items = new Set(vision.items.map((i) => i.id));
  for (const id of duplicates(vision.items.map((i) => i.id))) problems.push(`duplicate item id: ${id}`);
  for (const item of vision.items) checkItem(item, initiatives, traits, problems);
  for (const milestone of vision.milestones) checkMilestone(milestone, items, problems);
  if (problems.length) throw new Error(`vision.yaml is invalid:\n${problems.join('\n')}`);
  return vision;
}
