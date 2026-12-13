import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fixtureSource, githubSource, type StateFixture, type StateSource } from './github';
import { parseVision, splitName, type Effect, type Trait } from './schema';

export type MilestoneStatus = 'shipped' | 'next' | 'after';
export type VisionData = {
  initiatives: {
    id: string;
    short: string;
    role: string;
    text: string;
    hinge: boolean;
    from: string;
    to: string;
    shipped: number;
    total: number;
    items: string[];
  }[];
  items: {
    id: string;
    name: string;
    short: string;
    summary: string;
    why: string;
    initiative: string;
    issue: number | null;
    release: string | null;
    shipped: boolean;
  }[];
  milestones: {
    id: string;
    name: string;
    outcome: string;
    status: MilestoneStatus;
    milestone: number | null;
    release: string | null;
    items: string[];
  }[];
  traits: Trait[];
  effects: Record<string, Record<string, Effect>>;
};

type ItemState = { shipped: boolean };

async function itemShipped(
  issue: number | undefined,
  release: string | undefined,
  source: StateSource,
): Promise<boolean> {
  if (release !== undefined) return true;
  if (issue === undefined) return false;
  const state = await source.issue(issue);
  return state.state === 'closed' && state.stateReason === 'completed';
}

async function milestoneShipped(
  milestone: number | undefined,
  release: string | undefined,
  source: StateSource,
): Promise<boolean> {
  if (release !== undefined) return true;
  return milestone !== undefined && (await source.milestone(milestone)).state === 'closed';
}

export async function buildVision(yamlText: string, source: StateSource): Promise<VisionData> {
  const vision = parseVision(yamlText);
  const itemStates = new Map<string, ItemState>(
    await Promise.all(
      vision.items.map(
        async (item) => [item.id, { shipped: await itemShipped(item.issue, item.release, source) }] as const,
      ),
    ),
  );
  const shippedFlags = await Promise.all(
    vision.milestones.map((m) => milestoneShipped(m.milestone, m.release, source)),
  );
  const ordered = vision.milestones
    .map((m, i) => ({ m, shipped: shippedFlags[i] }))
    .sort((a, b) => a.m.order - b.m.order);
  const nextId = ordered.find((entry) => !entry.shipped)?.m.id;

  return {
    initiatives: vision.initiatives.map((initiative) => {
      const items = vision.items.filter((item) => item.initiative === initiative.id);
      const { from, to } = splitName(initiative.name)!;
      return {
        id: initiative.id,
        short: initiative.short,
        role: initiative.role,
        text: initiative.text,
        hinge: initiative.hinge === true,
        from,
        to,
        shipped: items.filter((item) => itemStates.get(item.id)!.shipped).length,
        total: items.length,
        items: items.map((item) => item.id),
      };
    }),
    items: vision.items.map((item) => ({
      id: item.id,
      name: item.name,
      short: item.short,
      summary: item.summary,
      why: item.why,
      initiative: item.initiative,
      issue: item.issue ?? null,
      release: item.release ?? null,
      shipped: itemStates.get(item.id)!.shipped,
    })),
    milestones: ordered.map(({ m, shipped }) => ({
      id: m.id,
      name: m.name,
      outcome: m.outcome,
      status: shipped ? 'shipped' : m.id === nextId ? 'next' : 'after',
      milestone: m.milestone ?? null,
      release: m.release ?? null,
      items: m.items,
    })),
    traits: vision.traits,
    effects: Object.fromEntries(vision.items.map((item) => [item.id, item.effects ?? {}])),
  };
}

if (import.meta.main) {
  const fixture = process.env.AUTARK8S_VISION_STATE;
  const source = fixture ? fixtureSource(JSON.parse(readFileSync(fixture, 'utf8')) as StateFixture) : githubSource();
  const data = await buildVision(readFileSync('src/data/vision.yaml', 'utf8'), source);
  const out = 'src/generated/vision.json';
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `${JSON.stringify(data, null, 2)}\n`);
  console.log(`vision: ${data.items.filter((item) => item.shipped).length} of ${data.items.length} items shipped`);
}
