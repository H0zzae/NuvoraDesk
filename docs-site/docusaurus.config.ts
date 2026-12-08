import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

// 배포 주소는 환경 변수로 바꾼다 (Vercel 프로젝트 설정 → Environment Variables)
//   DOCS_URL: 이 문서 사이트의 주소   예) https://nuvoradesk-docs.vercel.app
//   APP_URL : NuvoraDesk 앱 주소      예) https://nuvoradesk.vercel.app
const DOCS_URL = process.env.DOCS_URL ?? 'http://localhost:3200';
const APP_URL = process.env.APP_URL ?? 'http://localhost:3000';
const REPO_URL = 'https://github.com/H0zzae/NuvoraDesk';

const config: Config = {
  title: 'NuvoraDesk 문서',
  tagline: '고객 문의 통합 관리 시스템 NuvoraDesk의 사용자·관리자·개발자 문서',
  favicon: 'img/logo.svg',

  future: {
    v4: true,
  },

  url: DOCS_URL,
  baseUrl: '/',

  onBrokenLinks: 'throw',

  i18n: {
    defaultLocale: 'ko',
    locales: ['ko'],
  },

  // .md 파일은 일반 Markdown(CommonMark)으로, .mdx 파일만 MDX로 해석한다.
  // API 문서의 {project-ref} 같은 중괄호가 JSX로 해석되지 않게 하기 위함.
  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'throw',
    },
  },

  presets: [
    [
      'classic',
      {
        docs: {
          routeBasePath: '/', // 문서만 있는 사이트: 첫 화면이 곧 문서
          sidebarPath: './sidebars.ts',
          editUrl: `${REPO_URL}/tree/main/docs-site/`,
          showLastUpdateTime: true,
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    colorMode: {
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: 'NuvoraDesk 문서',
      logo: {
        alt: 'NuvoraDesk',
        src: 'img/logo.svg',
      },
      items: [
        {type: 'docSidebar', sidebarId: 'docs', position: 'left', label: '문서'},
        {href: APP_URL, label: 'NuvoraDesk 앱', position: 'right'},
        {href: REPO_URL, label: 'GitHub', position: 'right'},
      ],
    },
    footer: {
      style: 'light',
      copyright: `NuvoraDesk · Technical Writer 포트폴리오 프로젝트 · ${new Date().getFullYear()}`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
      additionalLanguages: ['bash', 'json', 'sql', 'http'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
