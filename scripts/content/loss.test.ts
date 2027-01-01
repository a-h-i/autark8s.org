import { expect, test } from 'bun:test';
import { lossesWithout, lossLine, surviveAnyHost } from './loss';
import type { Topology } from './topology';

// Each host as [control planes, workers] of one cluster, named host-1, host-2 and so on.
function oneCluster(...placed: [number, number][]): Topology {
  return {
    clusters: ['app'],
    hosts: placed.map(([controlPlane, workers], i) => ({
      name: `host-${i + 1}`,
      threads: 8,
      memoryGiB: 64,
      vms:
        controlPlane + workers ? [{ cluster: 'app', count: controlPlane + workers, controlPlane, wholePools: [] }] : [],
    })),
  };
}
const without = (host: string, topology: Topology) => {
  const [loss] = lossesWithout(host, topology);
  return { state: loss.state, line: lossLine(loss) };
};

test('one control plane: its host stops the API, and the workers left go on', () => {
  const topology = oneCluster([1, 1], [0, 1]);
  expect(without('host-1', topology)).toEqual({
    state: 'api-stops',
    line: 'Its only control plane was here. What runs on the one worker left keeps running, but nothing can be changed or moved until a control plane is back.',
  });
  expect(without('host-2', topology)).toEqual({
    state: 'api-works',
    line: 'It has its control plane and one of two workers left.',
  });
  expect(surviveAnyHost(topology)).toEqual([]);
});

test('two control planes: losing either stops the API', () => {
  const topology = oneCluster([1, 0], [1, 0], [0, 2]);
  for (const host of ['host-1', 'host-2']) {
    expect(without(host, topology)).toEqual({
      state: 'api-stops',
      line: 'Too few control planes are left. What runs on its two workers keeps running, but nothing can be changed or moved until a control plane is back.',
    });
  }
  expect(surviveAnyHost(topology)).toEqual([]);
});

test('three control planes on three hosts: the API works whichever host is lost', () => {
  const topology = oneCluster([1, 1], [1, 2], [1, 0]);
  expect(without('host-2', topology)).toEqual({
    state: 'api-works',
    line: 'It has two of three control planes and one of three workers left.',
  });
  expect(surviveAnyHost(topology)).toEqual(['app']);
});

test('three control planes, two of them on one host: that host stops the API', () => {
  const topology = oneCluster([2, 0], [1, 0], [0, 1]);
  expect(without('host-1', topology).state).toBe('api-stops');
  expect(without('host-2', topology).state).toBe('api-works');
  expect(surviveAnyHost(topology)).toEqual([]);
});

test('a cluster with nothing on the lost host is untouched', () => {
  expect(without('host-2', oneCluster([1, 1], [0, 0]))).toEqual({
    state: 'untouched',
    line: 'None of it ran on this host.',
  });
});

test('a cluster entirely on the lost host goes down', () => {
  const topology = oneCluster([3, 2], [0, 0]);
  expect(without('host-1', topology)).toEqual({ state: 'down', line: 'All of it ran on this host.' });
  expect(surviveAnyHost(topology)).toEqual([]);
});

test('a cluster that loses every worker says so', () => {
  expect(without('host-2', oneCluster([1, 0], [0, 2]))).toEqual({
    state: 'api-works',
    line: 'It has its control plane and none of its two workers left.',
  });
});

test('a worker pool with no node left is named', () => {
  const topology = oneCluster([1, 1], [0, 1]);
  topology.hosts[1].vms[0].wholePools = ['runners'];
  expect(without('host-2', topology).line).toBe(
    'It has its control plane and one of two workers left. The runners pool has none.',
  );
});
