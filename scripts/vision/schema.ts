import { parse } from 'yaml';

export type Initiative = { id: string; name: string; short: string; role: string; text: string; hinge?: boolean };
export type Item = {
  id: string;
  name: string;
  short: string;
  summary: string;
  initiative: string;
  why: string;
  gives?: string;
  costs?: string;
  issue?: number;
  release?: string;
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
export type Drawback = {
  id: string;
  name: string;
  summary: string;
  eased: string;
  planned: string;
  accepted: string;
};
export type Vision = {
  initiatives: Initiative[];
  items: Item[];
  milestones: Milestone[];
  drawbacks: Drawback[];
};

const RELEASE = /^v\d+\.\d+\.\d+$/;
const FROM_TO = /^From (.+?) to (.+)$/;
const DRAWBACK_FIELDS = ['id', 'name', 'summary', 'eased', 'planned', 'accepted'] as const;

export function splitName(name: string): { from: string; to: string } | null {
  const match = FROM_TO.exec(name);
  return match ? { from: match[1], to: match[2] } : null;
}

function duplicates(ids: string[]): string[] {
  return ids.filter((id, i) => ids.indexOf(id) !== i);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function checkInitiatives(list: Initiative[], problems: string[]): void {
  for (const id of duplicates(list.map((i) => i.id))) problems.push(`duplicate initiative id: ${id}`);
  for (const initiative of list) {
    if (!splitName(initiative.name)) problems.push(`initiative ${initiative.id}: name must read "From X to Y"`);
  }
  if (list.filter((i) => i.hinge).length !== 1) problems.push('exactly one initiative must be the hinge');
}

function checkItem(item: Item, initiatives: Set<string>, problems: string[]): void {
  if (!initiatives.has(item.initiative)) problems.push(`item ${item.id}: unknown initiative ${item.initiative}`);
  if (item.issue !== undefined && item.release !== undefined)
    problems.push(`item ${item.id}: names both an issue and a release`);
  if (item.issue !== undefined && !Number.isInteger(item.issue))
    problems.push(`item ${item.id}: issue must be a number`);
  if (item.release !== undefined && !RELEASE.test(item.release))
    problems.push(`item ${item.id}: release ${item.release} is not a vX.Y.Z tag`);
  if (item.gives !== undefined && !isNonEmptyString(item.gives))
    problems.push(`item ${item.id}: gives must be a non-empty string`);
  if (item.costs !== undefined && !isNonEmptyString(item.costs))
    problems.push(`item ${item.id}: costs must be a non-empty string`);
}

function checkMilestone(milestone: Milestone, items: Set<string>, problems: string[]): void {
  for (const id of milestone.items) if (!items.has(id)) problems.push(`milestone ${milestone.id}: unknown item ${id}`);
  if ((milestone.milestone === undefined) === (milestone.release === undefined))
    problems.push(`milestone ${milestone.id}: needs exactly one of milestone or release`);
  if (milestone.release !== undefined && !RELEASE.test(milestone.release))
    problems.push(`milestone ${milestone.id}: release ${milestone.release} is not a vX.Y.Z tag`);
}

function checkDrawbacks(list: Drawback[], problems: string[]): void {
  if (list.length === 0) problems.push('drawbacks must not be empty');
  for (const id of duplicates(list.map((d) => d.id))) problems.push(`duplicate drawback id: ${id}`);
  for (const drawback of list) {
    for (const field of DRAWBACK_FIELDS) {
      if (!isNonEmptyString(drawback?.[field]))
        problems.push(`drawback ${drawback?.id ?? 'unknown'}: ${field} must be a non-empty string`);
    }
  }
}

export function parseVision(text: string): Vision {
  const vision = parse(text) as Vision;
  const problems: string[] = [];
  for (const key of ['initiatives', 'items', 'milestones', 'drawbacks'] as const) {
    if (!Array.isArray(vision?.[key])) problems.push(`${key} must be a list`);
  }
  if (problems.length) throw new Error(problems.join('\n'));
  checkInitiatives(vision.initiatives, problems);
  const initiatives = new Set(vision.initiatives.map((i) => i.id));
  const items = new Set(vision.items.map((i) => i.id));
  for (const id of duplicates(vision.items.map((i) => i.id))) problems.push(`duplicate item id: ${id}`);
  for (const item of vision.items) checkItem(item, initiatives, problems);
  for (const milestone of vision.milestones) checkMilestone(milestone, items, problems);
  checkDrawbacks(vision.drawbacks, problems);
  if (problems.length) throw new Error(`vision.yaml is invalid:\n${problems.join('\n')}`);
  return vision;
}
