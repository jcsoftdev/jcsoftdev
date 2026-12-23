export interface App {
  name: string;
  purpose: string;
  url: string;
  screenshot: string;
}

export interface AppGroup {
  audience: string;
  apps: readonly App[];
}

export const APP_GROUPS: readonly AppGroup[] = [
  {
    audience: 'For developers',
    apps: [
      {
        name: 'project-brain',
        purpose:
          'Gives coding assistants a memory of your codebase: search by meaning and a graph of who calls what, all on your machine.',
        url: 'https://brain.jcsoftdev.com',
        screenshot: 'brain',
      },
      {
        name: 'jterm',
        purpose:
          'A native Mac terminal that runs coding agents side by side and reaches your phone when one needs an answer.',
        url: 'https://jterm.jcsoftdev.com',
        screenshot: 'jterm',
      },
      {
        name: 'kanbai',
        purpose:
          'A kanban board where agents claim tasks, do the work and hand it back for a person to review.',
        url: 'https://kanbai.jcsoftdev.com',
        screenshot: 'kanbai',
      },
      {
        name: '@jcsoftdev/ui',
        purpose:
          'A React component library that changes its whole look with a few attributes on the page.',
        url: 'https://ui.jcsoftdev.com',
        screenshot: 'ui',
      },
      {
        name: 'jtile',
        purpose:
          'Arranges the windows of your Mac side by side, with separate workspaces for home and each job.',
        url: 'https://github.com/jcsoftdev/homebrew-tap/releases',
        screenshot: 'jtile',
      },
    ],
  },
  {
    audience: 'For shops, restaurants and schools',
    apps: [
      {
        name: 'zoluy',
        purpose:
          'Takes restaurant bookings and orders over WhatsApp, offering only the tables that are free. In pilot in Lima.',
        url: 'https://zoluy.jcsoftdev.com',
        screenshot: 'zoluy',
      },
      {
        name: 'abonoya',
        purpose:
          'Reads the Yape and Plin payment alerts on the shop’s phone and says out loud who paid.',
        url: 'https://abonoya.com',
        screenshot: 'abonoya',
      },
      {
        name: 'Yachapp',
        purpose:
          'Turns a teacher’s unit into full lesson plans, inside the Word template their school already uses.',
        url: 'https://sesiones.jcsoftdev.com',
        screenshot: 'yachapp',
      },
      {
        name: 'Atemporall',
        purpose:
          'A platform for online stores, with catalog, stock and payments. This store sells clothes across Peru.',
        url: 'https://www.atemporall.com',
        screenshot: 'atemporall',
      },
    ],
  },
];

export const SCREENSHOT_WIDTHS = [640, 1120] as const;

export function screenshotPath(app: App, width: (typeof SCREENSHOT_WIDTHS)[number]): string {
  return `/apps/${app.screenshot}-${width}.webp`;
}
