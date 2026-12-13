import { readFileSync } from 'node:fs';
import { parseVision } from '../../scripts/vision/schema';
import type { StateFixture } from '../../scripts/vision/github';

export const COMPLETED_ISSUE = 128;

// Every issue and milestone the vision file names is open, except one issue closed as completed.
export function visionStateFixture(): StateFixture {
  const vision = parseVision(readFileSync('src/data/vision.yaml', 'utf8'));
  const issues = Object.fromEntries(
    vision.items.flatMap((item) =>
      item.issue === undefined
        ? []
        : [
            [
              item.issue,
              item.issue === COMPLETED_ISSUE
                ? { state: 'closed', stateReason: 'completed' }
                : { state: 'open', stateReason: null },
            ],
          ],
    ),
  );
  const milestones = Object.fromEntries(
    vision.milestones.flatMap((m) => (m.milestone === undefined ? [] : [[m.milestone, { state: 'open' }]])),
  );
  return { issues, milestones };
}
