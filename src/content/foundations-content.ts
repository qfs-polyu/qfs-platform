/**
 * Foundations: what quantitative finance is, what markets quants trade,
 * and why this platform teaches with stocks. Written in Chinese and English.
 */

import type {LocalText} from './localText';

export type IntroSection = {key: string; title: LocalText; paras: LocalText[]};

export const INTRO_SECTIONS: IntroSection[] = [
  {
    key: 'whatis',
    title: {en: 'What is quantitative finance?', zh: '什么是量化金融？'},
    paras: [
      {
        en: 'Quantitative finance ("quant") means making investment decisions with data, models and code — instead of gut feeling, news headlines, or a star manager\'s instinct.',
        zh: '量化金融（简称“量化”）指的是用数据、模型和代码来做投资决定——而不是凭感觉、看新闻标题，或者迷信某位明星基金经理的直觉。'
      },
      {
        en: 'The practical test: can the decision rule be written down and tested on history? "Buy when price is 10% above its 20-day average" is a quant rule — you can backtest it. "This CEO sounds trustworthy" is not.',
        zh: '判断一个做法算不算量化，有个简单的标准：这条决策规则能不能写下来，并且拿历史数据去检验？“价格比 20 日均价高出 10% 时买入”是一条量化规则——你可以用历史数据回测它。“这位 CEO 听起来很靠谱”就不是。'
      },
      {
        en: 'What quants actually do forms a pipeline: find signals that may explain returns (factors) → combine signals into a portfolio → execute trades efficiently → measure and control risk. Every lesson on this platform maps to one of these stages.',
        zh: '量化从业者的日常工作是一条流水线：先找可能解释收益的信号（叫作“因子”）→ 把信号组合成一个投资组合 → 高效地执行交易 → 衡量并控制风险。平台上的每一课，都对应这条流水线上的一个环节。'
      }
    ]
  },
  {
    key: 'vs',
    title: {
      en: 'Quant vs. discretionary — same market, different method',
      zh: '量化交易与主观交易——同一个市场，不同的方法'
    },
    paras: [
      {
        en: 'Discretionary traders study companies, news and charts, then decide case by case. Quant researchers turn the same ideas into explicit rules and let data judge them.',
        zh: '主观交易者研究公司、新闻和走势图，然后具体情况具体判断。量化研究员把同样的想法写成明确的规则，交给数据来评判。'
      },
      {
        en: 'Neither is "better". The quant way has one superpower for learners: every claim can be checked — you will spend most of your time here proving (or disproving) ideas with real data, not trusting anyone\'s story.',
        zh: '两种方法没有绝对的好坏。量化方法对学习者有一个特别大的优势：每一个说法都可以被检验——在这里，你会把大部分时间花在用真实数据去验证（或推翻）想法，而不是听别人讲故事。'
      }
    ]
  }
];

export type Market = {name: LocalText; desc: LocalText; example: LocalText};

export const MARKETS: Market[] = [
  {
    name: {en: 'Stocks', zh: '股票（Stocks）'},
    desc: {
      en: 'A share of ownership in a company. Prices move with earnings, sentiment and flows. No expiry, no leverage unless you borrow.',
      zh: '代表对一家公司的部分所有权。价格随公司盈利、市场情绪和资金流向而涨跌。股票没有到期日；除非你自己借钱买入，否则不带杠杆。'
    },
    example: {en: 'Tencent (0700.HK), Apple (AAPL)', zh: '腾讯控股（0700.HK）、苹果（AAPL）'}
  },
  {
    name: {en: 'ETFs', zh: '交易所交易基金（ETF）'},
    desc: {
      en: 'A basket (of stocks, bonds, commodities…) that trades like a single stock.',
      zh: '把一篮子资产（股票、债券、大宗商品等）打包在一起，却能像单只股票一样买卖的基金。'
    },
    example: {en: 'Tracker Fund of Hong Kong (2800.HK)', zh: '盈富基金（2800.HK）'}
  },
  {
    name: {en: 'Futures', zh: '期货（Futures）'},
    desc: {
      en: 'Contracts to buy/sell at a fixed price on a future date. Built-in leverage and expiry — bigger gains, bigger holes.',
      zh: '约定在将来某个日期、按事先定好的价格买入或卖出的合约。天生带杠杆，也有到期日——赚得更多，亏起来也更快。'
    },
    example: {en: 'Hang Seng Index futures', zh: '恒生指数期货'}
  },
  {
    name: {en: 'FX (currencies)', zh: '外汇（FX）'},
    desc: {
      en: 'Exchanging one currency for another; the largest market by volume, open 24/5.',
      zh: '把一种货币兑换成另一种货币；按成交额算是全球最大的市场，每周 5 天、每天 24 小时交易。'
    },
    example: {en: 'USD/HKD, EUR/USD', zh: '美元/港元（USD/HKD）、欧元/美元（EUR/USD）'}
  },
  {
    name: {en: 'Options', zh: '期权（Options）'},
    desc: {
      en: 'The right (not obligation) to buy or sell at a fixed price — asymmetric payoff, more math.',
      zh: '在约定价格买入或卖出的“权利”（而不是义务）——盈亏不对称，涉及的数学也更多。'
    },
    example: {en: 'AAPL calls', zh: '苹果（AAPL）的看涨期权'}
  },
  {
    name: {en: 'Crypto', zh: '加密货币（Crypto）'},
    desc: {
      en: 'Digital assets trading 24/7; very volatile, very young market.',
      zh: '全天候（每周 7 天、每天 24 小时）交易的数字资产；波动非常大，也是很年轻的市场。'
    },
    example: {en: 'Bitcoin, Ether', zh: '比特币、以太币'}
  }
];

export const WHY_STOCKS: LocalText[] = [
  {
    en: 'Free, clean, daily data — you can pull real history and test ideas from day one.',
    zh: '数据免费、干净，而且每天更新——第一天就能拿到真实的历史数据来检验想法。'
  },
  {
    en: 'No leverage or expiry to worry about while learning the basics.',
    zh: '学基础的时候，不用操心杠杆和到期日这些额外问题。'
  },
  {
    en: 'Every core skill — returns, risk, backtesting, factors — transfers directly to other instruments later.',
    zh: '这里学到的每一项核心技能——收益、风险、回测、因子——以后都能直接用到其他品种上。'
  }
];

export type TradingQuestion = {
  q: LocalText;
  options: LocalText[];
  answer: number;
  explain: LocalText;
};

export const QUIZ: TradingQuestion[] = [
  {
    q: {en: 'Which rule is the most "quantitative"?', zh: '下面哪一条规则最“量化”？'},
    options: [
      {
        en: 'Buy because the founder seemed confident in the interview',
        zh: '因为创始人接受访谈时显得很有信心，所以买入'
      },
      {en: 'Sell because a friend heard something at dinner', zh: '因为朋友吃饭时听到了一些消息，所以卖出'},
      {
        en: 'Buy when price closes above its 20-day average for 5 straight days',
        zh: '收盘价连续 5 天高于 20 日均价时买入'
      },
      {en: 'Hold because the chart "feels right"', zh: '因为走势图“看着顺眼”，所以继续持有'}
    ],
    answer: 2,
    explain: {
      en: 'Only the 20-day-average rule is explicit and testable on historical data — that is the quant test.',
      zh: '只有“20 日均价”这条规则写得很明确，可以用历史数据检验——这正是量化的标准。'
    }
  },
  {
    q: {
      en: 'Compared with stocks, futures contracts typically add…',
      zh: '和股票相比，期货合约通常多了什么？'
    },
    options: [
      {en: 'Leverage and an expiry date', zh: '杠杆和到期日'},
      {en: 'Ownership of the company', zh: '对公司的所有权'},
      {en: 'Dividend payments', zh: '分红派息'},
      {en: 'Lower price volatility always', zh: '价格波动总是更小'}
    ],
    answer: 0,
    explain: {
      en: 'Futures are leveraged contracts with delivery dates — risk management matters even more there.',
      zh: '期货是带杠杆、有交割日期的合约——在那里，风险管理更加重要。'
    }
  },
  {
    q: {
      en: 'This platform teaches quant with stocks mainly because…',
      zh: '本平台主要用股票来教量化，原因是……'
    },
    options: [
      {en: 'Stocks always go up', zh: '股票总是上涨'},
      {
        en: 'Stock data is free and clean, and the skills transfer to other instruments',
        zh: '股票数据免费又干净，学到的技能还能迁移到其他品种'
      },
      {en: 'Other instruments are illegal', zh: '其他品种是违法的'},
      {en: 'Stocks have no risk', zh: '股票没有风险'}
    ],
    answer: 1,
    explain: {
      en: 'Free real data lets you test ideas from day one; returns, risk and backtesting concepts carry over.',
      zh: '免费的真实数据让你第一天就能检验想法；收益、风险、回测这些概念在其他品种上同样适用。'
    }
  }
];
