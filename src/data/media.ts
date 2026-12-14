// Curate by credited publisher. Add a newsroom here only after reviewing its
// reporting. A syndication host is credited separately and never counts as a source.
export const outlets = {
  JiQizhixin: '机器之心',
  QbitAI: '量子位',
  Yicai: '第一财经',
} as const;

// One entry per story, dated to the linked edition.
// English and Chinese text are short editorial descriptions, not verbatim headlines.
interface Story {
  project: string;
  date: string;
  outlet: keyof typeof outlets;
  via?: [string, string];
  en: string;
  zh: string;
  url: string;
  weibo?: string;
}

const stories: Story[] = [
  {
    project: 'code-world-model-2', date: '2026-11-18',
    outlet: 'JiQizhixin',
    via: ['via iFeng', '凤凰网转载'],
    en: 'How Code World Model 2.0 renders a 30-minute race in a single shot',
    zh: 'Code World Model 2.0 如何连续生成 30 分钟的赛车画面',
    url: 'https://tech.ifeng.com/c/8y9IVSmQ9pS',
    weibo: 'https://m.weibo.cn/2/detail/5366590129572113',
  },
  {
    project: 'llada-image', date: '2026-09-07',
    outlet: 'JiQizhixin',
    via: ['via Sina Finance', '新浪财经转载'],
    en: 'Why LLaDA-Image learns from images before it sees captions',
    zh: 'LLaDA-Image 为什么先学图像，再学图文配对',
    url: 'https://finance.sina.com.cn/roll/2026-09-07/doc-iniqzhfv0208073.shtml',
  },
  {
    project: 'llada-moe-v2', date: '2026-08-11',
    outlet: 'JiQizhixin',
    via: ['via Sina Finance', '新浪财经转载'],
    en: 'What LLaDA MoE v2 reveals about scaling diffusion language models',
    zh: '从 LLaDA MoE v2 看扩散语言模型的扩展定律',
    url: 'https://finance.sina.com.cn/roll/2026-08-11/doc-inimxvum4199401.shtml',
  },
  {
    project: 'llada-2-2', date: '2026-07-28',
    outlet: 'JiQizhixin',
    via: ['via Sina Finance', '新浪财经转载'],
    en: 'How LLaDA2.2 revises an agent’s actions using feedback',
    zh: 'LLaDA2.2 如何根据环境反馈调整智能体的下一步行动',
    url: 'https://finance.sina.com.cn/roll/2026-07-28/doc-inikimep0390948.shtml',
  },
  {
    project: 'llada-2-2', date: '2026-07-27',
    outlet: 'Yicai',
    en: 'Ant releases LLaDA2.2 for agent tasks',
    zh: '蚂蚁发布面向智能体任务的 LLaDA2.2',
    url: 'https://www.yicai.com/news/103293756.html',
  },
  {
    project: 'llada-2-1', date: '2026-02-12',
    outlet: 'QbitAI',
    via: ['via BAAI Hub', '智源社区转载'],
    en: 'How token editing speeds up text generation in LLaDA2.1',
    zh: 'LLaDA2.1 怎样通过编辑已有文本加快生成速度',
    url: 'https://hub.baai.ac.cn/view/52499',
  },
  {
    project: 'llada-2-1', date: '2026-02-11',
    outlet: 'JiQizhixin',
    via: ['Sina News', '新浪新闻'],
    en: 'A closer look at LLaDA2.1 Mini and Flash',
    zh: '从 Mini 到 Flash，看 LLaDA2.1 如何平衡速度与质量',
    url: 'https://k.sina.cn/article_3996876140_ee3b7d6c001016hfm.html?from=tech&subch=otech',
  },
  {
    project: 'llada-2-0', date: '2025-12-12',
    outlet: 'QbitAI',
    via: ['Sina Finance', '新浪财经'],
    en: 'Junbo Zhao on how LLaDA2.0 moves beyond next-token prediction',
    zh: '赵俊博谈 LLaDA2.0 如何跳出逐字生成的限制',
    url: 'https://t.cj.sina.com.cn/articles/view/6105753431/16bee675701901bki2',
  },
  {
    project: 'llada-2-0', date: '2025-12-12',
    outlet: 'JiQizhixin',
    via: ['via Sina Finance', '新浪财经转载'],
    en: 'How the LLaDA2.0 team scaled diffusion to 100 billion parameters',
    zh: '解读 LLaDA2.0 技术报告，扩散语言模型如何走向千亿参数',
    url: 'https://finance.sina.com.cn/roll/2025-12-12/doc-inhapfir5360208.shtml',
  },
  {
    project: 'llada-moe-7b-a1b', date: '2025-09-12',
    outlet: 'QbitAI',
    via: ['via Sina Finance', '新浪财经转载'],
    en: 'The LLaDA-MoE debut at the INCLUSION Conference',
    zh: '蚂蚁与中国人民大学在外滩大会发布 LLaDA-MoE',
    url: 'https://finance.sina.com.cn/stock/t/2025-09-12/doc-infqevpt3105177.shtml',
  },
];

export const media = stories.toSorted((a, b) => b.date.localeCompare(a.date));
