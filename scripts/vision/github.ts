export type IssueState = { state: string; stateReason: string | null };
export type MilestoneState = { state: string };
export type StateSource = {
  issue(number: number): Promise<IssueState>;
  milestone(number: number): Promise<MilestoneState>;
};

const REPO = 'a-h-i/autark8s';

async function get(path: string, token: string | undefined): Promise<Record<string, unknown>> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`https://api.github.com/repos/${REPO}/${path}`, { headers });
  if (!response.ok) throw new Error(`GitHub ${path}: ${response.status} ${response.statusText}`);
  return (await response.json()) as Record<string, unknown>;
}

export function githubSource(token = process.env.GH_TOKEN): StateSource {
  return {
    async issue(number) {
      const body = await get(`issues/${number}`, token);
      return { state: String(body.state), stateReason: (body.state_reason as string | null) ?? null };
    },
    async milestone(number) {
      const body = await get(`milestones/${number}`, token);
      return { state: String(body.state) };
    },
  };
}

export type StateFixture = { issues: Record<string, IssueState>; milestones: Record<string, MilestoneState> };

export function fixtureSource(fixture: StateFixture): StateSource {
  return {
    issue(number) {
      const state = fixture.issues[number];
      if (!state) return Promise.reject(new Error(`fixture has no issue ${number}`));
      return Promise.resolve(state);
    },
    milestone(number) {
      const state = fixture.milestones[number];
      if (!state) return Promise.reject(new Error(`fixture has no milestone ${number}`));
      return Promise.resolve(state);
    },
  };
}
