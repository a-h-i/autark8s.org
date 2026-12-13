const COLOURS = ['c-a', 'c-b', 'c-c'];

export const clusterClass = (clusters: string[], cluster: string): string =>
  COLOURS[clusters.indexOf(cluster) % COLOURS.length];
