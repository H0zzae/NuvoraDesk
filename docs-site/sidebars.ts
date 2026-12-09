import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

// 독자별로 문서를 묶는다: 처음 보는 사람 → 사용자(고객·상담원) → 관리자 → 개발자 → 문제 해결
const sidebars: SidebarsConfig = {
  docs: [
    {
      type: 'category',
      label: '시작하기',
      collapsed: false,
      items: ['intro', 'ia'],
    },
    {
      type: 'category',
      label: '사용 가이드',
      collapsed: false,
      items: ['user-guide', 'agent-guide', 'admin-guide'],
    },
    {
      type: 'category',
      label: '개발자',
      collapsed: false,
      items: ['api', 'email-notification'],
    },
    {
      type: 'category',
      label: '도움말',
      collapsed: false,
      items: ['faq'],
    },
  ],
};

export default sidebars;
