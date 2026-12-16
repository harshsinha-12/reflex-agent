/* The four scripted tasks. Nothing here touches a real Mac or a real model. */
export const ORDER = ['tidy', 'test', 'papers', 'night'] as const;
export type TaskKey = (typeof ORDER)[number];

export type Scene = {
  moved: number;
  read: number;
  gathered: boolean;
  note: boolean;
  found: boolean;
  target: boolean;
  on: boolean;
};
export const EMPTY_SCENE: Scene = {
  moved: 0,
  read: 0,
  gathered: false,
  note: false,
  found: false,
  target: false,
  on: false,
};

export type TaskContext = {
  wait: (ms: number) => Promise<void>;
  runStep: (title: string, detail: string, during?: () => Promise<void>) => Promise<void>;
  addStep: (title: string, detail: string) => number;
  setDetail: (id: number, detail: string) => void;
  finishStep: (id: number) => void;
  show: (patch: Partial<Scene>) => void;
  /* What Stop should report as already done. */
  partial: (text: string) => void;
};

export type Task = {
  phrase: string;
  say: string;
  app: string;
  steps: [title: string, detail: string][];
  approve?: { text: string; list: string[] };
  declined: string;
  done: string;
  skill: string;
  during?: (index: number, context: TaskContext) => Promise<void>;
  act: (context: TaskContext) => Promise<void>;
};

export const FILES: [name: string, folder: number][] = [
  ['invoice-oct.pdf', 0],
  ['IMG_2041.heic', 1],
  ['setup.dmg', 2],
  ['cab-receipt.pdf', 0],
  ['beach.jpg', 1],
  ['app-2.1.pkg', 2],
  ['rent-nov.pdf', 0],
  ['scan-03.png', 1],
  ['tools.zip', 2],
];
export const FOLDERS = ['Receipts', 'Photos', 'Installers'];
export const TINTS = ['#E4572E', '#7C9A72', '#B8852F'];
export const PAPERS = [
  'Attention routing for GUI agents',
  'Grounding clicks in screenshots',
  'When agents should ask',
  'Caching skills that drift',
  'Measuring task success',
];

const UNCHANGED = 'Okay. Nothing was changed.';

export const TASKS: Record<TaskKey, Task> = {
  tidy: {
    phrase: 'Tidy my Downloads',
    say: 'Tidy my Downloads.',
    app: 'Finder',
    steps: [
      ['Look in Downloads', '9 loose files'],
      ['Plan the moves', 'by type, nothing gets deleted'],
    ],
    approve: {
      text: 'Move 9 files into 3 folders?',
      list: [
        'invoice-oct.pdf to Receipts',
        'IMG_2041.heic to Photos',
        'setup.dmg to Installers',
        'and 6 more',
      ],
    },
    declined: UNCHANGED,
    done: 'Moved 9 files and checked each one. Nothing was deleted.',
    skill: 'Tidy Downloads',
    async act({ addStep, finishStep, setDetail, runStep, show, partial, wait }) {
      const step = addStep('Move the files', '0 of 9');
      for (let i = 1; i <= FILES.length; i++) {
        await wait(230);
        show({ moved: i });
        setDetail(step, `${i} of 9`);
        partial(`${i} of 9 files had already moved.`);
      }
      finishStep(step);
      await runStep('Check each one landed', '');
    },
  },
  test: {
    phrase: 'Why is this test failing?',
    say: 'Why is this test failing?',
    app: 'Editor',
    steps: [
      ['Open the project', 'straight to the folder'],
      ['Find the failing test', 'retry.test.ts'],
    ],
    approve: { text: 'Run the tests in this folder?', list: ['npm test, in ~/code/sample-app'] },
    declined: UNCHANGED,
    done: 'The test expects 3 calls. The loop on line 41 only makes 2.',
    skill: 'Explain a failing test',
    async act({ runStep, show }) {
      await runStep('Run the tests', '1 failing');
      await runStep('Read the error next to the code', '');
      show({ found: true });
    },
  },
  papers: {
    phrase: 'Sum up my open papers',
    say: 'Sum up my open papers.',
    app: 'Browser',
    steps: [
      ['Find the paper tabs', '5 found'],
      ['Read them side by side', 'read only'],
    ],
    declined: UNCHANGED,
    done: 'A one-page note with 5 sources is ready. Nothing was posted or shared.',
    skill: 'Sum up open papers',
    async during(index, { show, wait }) {
      if (index !== 1) return;
      for (let read = 1; read <= PAPERS.length; read++) {
        show({ read });
        await wait(130);
      }
    },
    async act({ addStep, finishStep, show, wait }) {
      const step = addStep('Write one page with sources', '');
      show({ gathered: true });
      await wait(500);
      show({ note: true });
      await wait(500);
      finishStep(step);
    },
  },
  night: {
    phrase: 'Where is Night Shift?',
    say: 'Where is Night Shift?',
    app: 'Settings',
    steps: [
      ['Open System Settings', ''],
      ['Go to Displays', ''],
      ['Point to it', 'highlighted on screen'],
    ],
    approve: { text: 'It is right here. Turn it on?', list: [] },
    declined: 'Left it off. You know where it is now.',
    done: 'Night Shift is on.',
    skill: 'Turn on Night Shift',
    async during(index, { show }) {
      if (index === 2) show({ target: true });
    },
    async act({ runStep, show }) {
      await runStep('Turn on Night Shift', '');
      show({ on: true, target: false });
    },
  },
};
