/**
 * Placement assessment — 13 single-choice questions in Chinese and English.
 * Scores map to a recommended starting level on the learning map.
 * Draft content: to be refined by the content leads (三原则 applies).
 */

import type {LocalText} from './localText';
import {levelUnits} from './curriculum';

/** localStorage key of the latest placement result (kept in this browser only). */
export const PLACEMENT_STORAGE_KEY = 'qfs_placement_v1';

export type Area = 'finance' | 'programming' | 'quant' | 'profile';

export type Question = {
  id: number;
  area: Area;
  q: LocalText;
  options: LocalText[];
  /** score awarded per option; profile questions carry meta instead */
  scores?: number[];
  meta?: string[]; // for profile answers: english level or track tag
};

/** An option that reads the same in both languages, such as code or a number. */
const both = (line: string): LocalText => ({en: line, zh: line});

export const QUESTIONS: Question[] = [
  // Finance basics (4)
  {
    id: 1,
    area: 'finance',
    q: {
      en: 'In market language, "bullish" means you expect prices to…',
      zh: '在市场用语里，“看涨”（bullish）的意思是你预期价格会……',
    },
    options: [
      {en: 'Rise', zh: '上涨'},
      {en: 'Fall', zh: '下跌'},
      {en: 'Stay flat', zh: '横盘不动'},
      {en: 'Stop trading', zh: '停止交易'},
    ],
    scores: [1, 0, 0, 0],
  },
  {
    id: 2,
    area: 'finance',
    q: {
      en: 'You buy one share at $100 and sell it at $110. Your return is closest to…',
      zh: '你花 100 美元买入一股，再以 110 美元卖出。你的收益率最接近……',
    },
    options: [both('1%'), both('10%'), both('110%'), both('$110')],
    scores: [0, 1, 0, 0],
  },
  {
    id: 3,
    area: 'finance',
    q: {
      en: 'Diversification — holding many different assets — mainly aims to…',
      zh: '分散投资——也就是同时持有多种不同的资产——主要目的是……',
    },
    options: [
      {en: 'Guarantee profit', zh: '保证盈利'},
      {en: 'Reduce risk by not betting on one thing', zh: '不把鸡蛋放在一个篮子里，从而降低风险'},
      {en: 'Increase trading fees', zh: '增加交易手续费'},
      {en: 'Avoid paying tax', zh: '避税'},
    ],
    scores: [0, 1, 0, 0],
  },
  {
    id: 4,
    area: 'finance',
    q: {
      en: 'A stock\'s "volume" on a day measures…',
      zh: '一只股票某一天的“成交量”，衡量的是……',
    },
    options: [
      {en: 'The company\'s profit', zh: '公司的利润'},
      {en: 'How many shares changed hands', zh: '有多少股被买卖了（换了手）'},
      {en: 'The dividend paid', zh: '发了多少股息'},
      {en: 'The number of employees', zh: '员工的数量'},
    ],
    scores: [0, 1, 0, 0],
  },
  // Programming basics (4)
  {
    id: 5,
    area: 'programming',
    q: {
      en: 'In Python, print("hello") will…',
      zh: '在 Python 里，print("hello") 的作用是……',
    },
    options: [
      {en: 'Store "hello" in a file', zh: '把 "hello" 存进文件'},
      {en: 'Show "hello" in the console', zh: '在屏幕上显示 "hello"'},
      {en: 'Draw "hello" on a chart', zh: '在图表上画出 "hello"'},
      {en: 'Delete "hello" from memory', zh: '把 "hello" 从内存里删除'},
    ],
    scores: [0, 1, 0, 0],
  },
  {
    id: 6,
    area: 'programming',
    q: {
      en: 'Which line stores the number 5 in a variable named price?',
      zh: '下面哪一行代码，把数字 5 存进了名为 price 的变量？',
    },
    options: [both('price = 5'), both('price: 5'), both('5 = price'), both('int price 5')],
    scores: [1, 0, 0, 0],
  },
  {
    id: 7,
    area: 'programming',
    q: {
      en: 'A for loop is used to…',
      zh: 'for 循环的作用是……',
    },
    options: [
      {en: 'Repeat steps over a sequence', zh: '对一串数据重复执行同样的步骤'},
      {en: 'Define a function', zh: '定义一个函数'},
      {en: 'Install a library', zh: '安装一个库'},
      {en: 'Stop the program', zh: '终止程序'},
    ],
    scores: [1, 0, 0, 0],
  },
  {
    id: 8,
    area: 'programming',
    q: {
      en: 'The pandas library is mainly used for…',
      zh: 'pandas 这个库主要用来……',
    },
    options: [
      {en: 'Building websites', zh: '搭建网站'},
      {en: 'Working with tables and time series', zh: '处理表格数据和时间序列'},
      {en: 'Editing photos', zh: '修图'},
      {en: 'Sending emails', zh: '发邮件'},
    ],
    scores: [0, 1, 0, 0],
  },
  // Quant concepts (3)
  {
    id: 9,
    area: 'quant',
    q: {
      en: 'A "backtest" means…',
      zh: '“回测”（backtest）的意思是……',
    },
    options: [
      {en: 'Testing a strategy on historical data', zh: '用历史数据检验一个策略'},
      {en: 'Trading with real money', zh: '用真金白银去交易'},
      {en: 'Reading the company\'s annual report', zh: '阅读公司年报'},
      {en: 'Stress-testing a server', zh: '给服务器做压力测试'},
    ],
    scores: [1, 0, 0, 0],
  },
  {
    id: 10,
    area: 'quant',
    q: {
      en: 'In quantitative investing, a "factor" is…',
      zh: '在量化投资里，“因子”（factor）指的是……',
    },
    options: [
      {en: 'A fee charged by the broker', zh: '券商收取的费用'},
      {en: 'A measurable signal that may explain returns', zh: '一个可以量化、并且可能解释收益差异的信号'},
      {en: 'The color of a candlestick', zh: 'K 线的颜色'},
      {en: 'A type of bank account', zh: '一种银行账户'},
    ],
    scores: [0, 1, 0, 0],
  },
  {
    id: 11,
    area: 'quant',
    q: {
      en: 'Simulated ("paper") trading differs from real trading because…',
      zh: '模拟交易（也叫“纸面交易”）和真实交易的不同之处在于……',
    },
    options: [
      {en: 'No real money is at risk', zh: '不会有真钱亏损的风险'},
      {en: 'Profits are guaranteed', zh: '保证盈利'},
      {en: 'Prices move faster', zh: '价格波动更快'},
      {en: 'There are no prices at all', zh: '完全没有价格'},
    ],
    scores: [1, 0, 0, 0],
  },
  // Profile (2)
  {
    id: 12,
    area: 'profile',
    q: {
      en: 'How comfortable are you learning from English materials?',
      zh: '你阅读英文材料（比如英文论文、技术文档）的情况是？',
    },
    options: [
      {en: 'Very comfortable', zh: '很自如'},
      {en: 'Okay with some dictionary help', zh: '查查词典也没问题'},
      {en: 'Quite difficult', zh: '比较吃力'},
    ],
    meta: ['en-high', 'en-mid', 'en-low'],
  },
  {
    id: 13,
    area: 'profile',
    q: {
      en: 'Which track interests you most right now?',
      zh: '你现在最感兴趣的是哪个方向？',
    },
    options: [
      {en: 'Trading — markets, charts, simulation', zh: '行情与交易——市场、图表、模拟交易'},
      {en: 'Research — factors, papers, backtests', zh: '量化研究——因子、论文、回测'},
      {en: 'Coding — Python and data skills', zh: 'Python 编程——用代码处理数据'},
      {en: 'All of them equally', zh: '都一样感兴趣'},
    ],
    meta: ['trading', 'research', 'coding', 'all'],
  },
];

export type PlacementResult = {
  level: 'L0' | 'L1' | 'L2' | 'L3';
  reasonKey: string;
  track: 'trading' | 'research' | 'coding' | 'all';
  english: 'en-high' | 'en-mid' | 'en-low';
  scores: {finance: number; programming: number; quant: number};
};

export function scorePlacement(answers: Record<number, number>): PlacementResult {
  let finance = 0;
  let programming = 0;
  let quant = 0;
  let track: PlacementResult['track'] = 'all';
  let english: PlacementResult['english'] = 'en-mid';
  for (const question of QUESTIONS) {
    const pick = answers[question.id];
    if (pick === undefined) continue;
    if (question.area === 'finance') finance += question.scores?.[pick] ?? 0;
    if (question.area === 'programming') programming += question.scores?.[pick] ?? 0;
    if (question.area === 'quant') quant += question.scores?.[pick] ?? 0;
    if (question.id === 12) english = (question.meta?.[pick] as PlacementResult['english']) ?? 'en-mid';
    if (question.id === 13) track = (question.meta?.[pick] as PlacementResult['track']) ?? 'all';
  }

  let level: PlacementResult['level'];
  let reasonKey: string;
  if (programming >= 3 && quant >= 2) {
    level = 'L3';
    reasonKey = 'reasonL3';
  } else if (programming >= 3) {
    level = 'L2';
    reasonKey = 'reasonL2';
  } else if (finance >= 2) {
    level = 'L1';
    reasonKey = 'reasonL1';
  } else {
    level = 'L0';
    reasonKey = 'reasonL0';
  }

  return {level, reasonKey, track, english, scores: {finance, programming, quant}};
}

export type PlacementStart = {href: string; labelKey: string};

const START_LABEL: Record<PlacementResult['level'], string> = {
  L0: 'startL0',
  L1: 'startL1',
  L2: 'startL2',
  L3: 'startL3',
};

/** Whose first open unit the start button leads to. L2 has no lessons yet, so
 *  its learners begin with the L0 market content. */
const START_CONTENT: Record<PlacementResult['level'], PlacementResult['level']> = {
  L0: 'L0',
  L1: 'L1',
  L2: 'L0',
  L3: 'L3',
};

/** Target of the start button on the result page. */
export function placementStart(result: Pick<PlacementResult, 'level'>): PlacementStart {
  const first = levelUnits(START_CONTENT[result.level]).find((unit) => unit.live);
  return {href: first?.href ?? '/learn', labelKey: START_LABEL[result.level]};
}
