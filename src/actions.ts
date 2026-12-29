// The book fills these in when it mounts; pages only call them.
export const actions = {
  open: () => {}, go: (_page: number) => {}, film: () => {}, letter: () => {}, save: (_what: 'spread' | 'board' | 'wall') => {},
  /** True when the pointer travelled, so the tap was really a page drag. */
  moved: (_e: { clientX: number; clientY: number; detail: number }) => false as boolean,
};
