const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

export const say = (n: number): string => NUMBERS[n] ?? String(n);
export const few = (n: number, what: string): string => `${say(n)} ${what}${n === 1 ? '' : 's'}`;
export const list = (names: string[]): string => new Intl.ListFormat('en-GB').format(names);
