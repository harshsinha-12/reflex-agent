/* Every screen of the Mac app, in the order someone meets them. The id is also the URL hash. */
export const GROUPS = [
  {
    name: 'Set up',
    screens: [
      ['install', 'Install'],
      ['permissions', 'Permissions'],
      ['model', 'Model'],
    ],
  },
  {
    name: 'Every day',
    screens: [
      ['menu', 'Menu bar'],
      ['talk', 'Talk'],
      ['working', 'Planning'],
      ['approve', 'Approve'],
      ['moving', 'Working'],
      ['stopped', 'Stopped part way'],
      ['done', 'Done'],
      ['unchanged', 'Nothing changed'],
      ['send', 'Before sending'],
    ],
  },
  {
    name: 'Manage',
    screens: [
      ['history', 'History'],
      ['skills', 'Skills'],
      ['review', 'Review a skill'],
      ['settings', 'Settings'],
      ['problems', 'When things break'],
    ],
  },
] as const;

export type ScreenId = (typeof GROUPS)[number]['screens'][number][0];

export const IDS: ScreenId[] = GROUPS.flatMap((group) => group.screens.map(([id]) => id));
export const titleOf = (id: ScreenId) =>
  GROUPS.flatMap((group) => [...group.screens]).find(([key]) => key === id)![1];

/* `live` marks a screen reached by using the prototype, so it may move on by itself. */
export type Go = (id: ScreenId, live?: boolean) => void;
