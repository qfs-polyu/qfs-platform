/**
 * Quote-page anatomy content — a mock HK quote panel with clickable hotspots,
 * written in Chinese and English.
 * Price fields use REAL Tencent (0700.HK) values from 2026-10-30 (our cached
 * data); intraday-derived stats (量比) and valuation multiples (PE) are clearly
 * marked illustrative.
 */

import type {LocalText} from './localText';
import type {TradingQuestion} from './foundations-content';

export type Hotspot = {
  id: string;
  /** Name on the panel. */
  label: LocalText;
  value: LocalText;
  /** Short location description. */
  where: LocalText;
  what: LocalText;
  how: LocalText;
  signal: LocalText;
};

export const QUOTE: {symbol: string; name: LocalText} = {
  symbol: '0700.HK',
  name: {en: 'Tencent', zh: '腾讯控股'}
};

/** Text that is only numbers and symbols reads the same in both languages. */
const both = (line: string): LocalText => ({en: line, zh: line});

export const HOTSPOTS: Hotspot[] = [
  {
    id: 'name',
    label: {en: 'Name / Code', zh: '名称 / 代码'},
    value: {en: 'Tencent · 0700', zh: '腾讯控股 · 0700'},
    where: {en: 'top-left of the panel', zh: '面板左上角'},
    what: {
      en: 'The stock’s identity: company name plus its exchange code. 0700 means it trades on the Hong Kong Stock Exchange (HKEX) main board.',
      zh: '这只股票的“身份”：公司名称加上它的交易所代码。0700 表示它在香港交易所（港交所）主板上市交易。'
    },
    how: {
      en: 'Assigned by the exchange at listing. The .HK suffix is how data vendors mark HK-listed names.',
      zh: '代码由交易所在上市时分配。数据服务商习惯用 .HK 后缀来标记在香港上市的证券。'
    },
    signal: {
      en: 'Identity, not a signal — but check you are trading the RIGHT share class (some firms list multiple classes).',
      zh: '这只是身份信息，不是买卖信号——不过要确认你交易的是正确的股份类别（有些公司会同时上市不止一类股份）。'
    }
  },
  {
    id: 'last',
    label: {en: 'Last / Change %', zh: '最新价 / 涨跌幅'},
    value: both('383.6  +6.0  +1.59%'),
    where: {en: 'top of the panel, largest font', zh: '面板最上方，字号最大'},
    what: {
      en: 'The latest traded price, and its change versus the PREVIOUS CLOSE (377.6 on 2026-10-29) in money and percent.',
      zh: '最新成交价，以及它相对“昨收价”（2026 年 10 月 29 日的 377.6）的变化——既有涨跌金额，也有涨跌百分比。'
    },
    how: {
      en: 'Change% = (Last − PrevClose) / PrevClose. Here: (383.6 − 377.6) / 377.6 = +1.59%.',
      zh: '涨跌幅 =（最新价 − 昨收价）/ 昨收价。这里是：(383.6 − 377.6) / 377.6 = +1.59%。'
    },
    signal: {
      en: 'Direction of the day so far. Red/green conventions differ by market — on this platform green = up.',
      zh: '显示当天到目前为止的涨跌方向。不同市场对红和绿的用法不一样——在本平台，绿色代表上涨。'
    }
  },
  {
    id: 'ohlc',
    label: {en: 'Open / High / Low / Prev Close', zh: '今开 / 最高 / 最低 / 昨收'},
    value: both('376.4 / 387.6 / 375.2 / 377.6'),
    where: {en: 'the four-cell row under the last price', zh: '最新价下面那一行四格'},
    what: {
      en: 'Today’s opening, intraday high, intraday low, and yesterday’s closing price. Real values from 2026-10-30.',
      zh: '今天的开盘价、盘中最高价、盘中最低价，以及昨天的收盘价。都是 2026 年 10 月 30 日的真实数据。'
    },
    how: {
      en: 'Recorded by the exchange as trading happens. High/Low frame the day’s range; Open vs Prev Close shows the overnight gap.',
      zh: '由交易所在交易过程中实时记录。最高价和最低价划出了当天的价格区间；开盘价和昨收价的差距，反映的是隔夜跳空。'
    },
    signal: {
      en: 'A close near the High = buyers in control all day; a close near the Low = the opposite. Big gaps vs Prev Close often follow news.',
      zh: '收盘价接近最高价，说明买方全天占优；接近最低价则相反。开盘价和昨收价差距很大，往往是消息面引起的。'
    }
  },
  {
    id: 'volume',
    label: {en: 'Volume / Turnover', zh: '成交量 / 成交额'},
    value: {en: '22.27M shares / ≈ HK$8.6B', zh: '22.27M 股 / 约 86 亿港元'},
    where: {en: 'the pair under the OHLC row', zh: '开高低收那一行下面的两个数字'},
    what: {
      en: 'Volume = how many shares changed hands today (real: 22,269,954). Turnover = the money value of those shares.',
      zh: '成交量 = 今天一共换了多少手（真实数据：22,269,954 股）。成交额 = 这些股份按成交价算下来的总金额。'
    },
    how: {
      en: 'Turnover ≈ volume × average traded price. Volume counts shares; turnover counts dollars.',
      zh: '成交额 ≈ 成交量 × 平均成交价。成交量数的是“多少股”，成交额数的是“多少钱”。'
    },
    signal: {
      en: 'Volume is the conviction behind the move (see the Indicator Lab). Price moves on heavy volume carry more information.',
      zh: '成交量是价格变动背后的“坚定程度”（可以对照指标学堂）。放量时的价格变动，包含的信息更多。'
    }
  },
  {
    id: 'turnover-rate',
    label: {en: 'Turnover Rate', zh: '换手率'},
    value: both('≈ 0.24%'),
    where: {en: 'stats column (illustrative scale)', zh: '统计数据栏（示意比例）'},
    what: {
      en: 'What fraction of the company’s freely tradable shares changed hands today.',
      zh: '公司可自由流通的股份中，今天有多少比例换了主人。'
    },
    how: {
      en: 'Turnover rate = today’s volume ÷ free-float shares. Tencent has ≈ 9.2bn shares, so 22.27M ÷ 9,200M ≈ 0.24%.',
      zh: '换手率 = 今日成交量 ÷ 流通股数。腾讯约有 92 亿股，所以 22.27M ÷ 9,200M ≈ 0.24%。'
    },
    signal: {
      en: 'Activity meter. A sudden jump in turnover rate = unusual attention — news, results, or big money repositioning.',
      zh: '它是一只“活跃度温度计”。换手率突然升高 = 市场对它的关注不寻常——可能是有新闻、发了业绩，或者大资金在调仓。'
    }
  },
  {
    id: 'vol-ratio',
    label: {en: 'Volume Ratio (量比)', zh: '量比'},
    value: {en: '≈ 1.18 (illustrative)', zh: '≈ 1.18（示意值）'},
    where: {en: 'stats column — intraday stat, illustrative here', zh: '统计数据栏——这是盘中指标，这里用的是示意值'},
    what: {
      en: 'Today’s pace of trading versus the recent average pace.',
      zh: '今天的成交节奏，和最近几天的平均节奏相比快还是慢。'
    },
    how: {
      en: '量比 = (today’s volume ÷ minutes elapsed) ÷ (past 5 days’ volume ÷ full day minutes). 1.0 = normal pace; >1.5 = heating up; <0.7 = quiet.',
      zh: '量比 =（今日成交量 ÷ 已交易分钟数）÷（过去 5 天成交量 ÷ 全天交易分钟数）。1.0 表示节奏正常；大于 1.5 说明在升温；小于 0.7 说明很清淡。'
    },
    signal: {
      en: 'Early-day volume spikes often lead price moves. Needs intraday data, so this demo value is illustrative.',
      zh: '盘初突然放量，往往会领先于价格变动。这个指标需要盘中数据，所以这里的演示数值只是示意。'
    }
  },
  {
    id: 'mktcap',
    label: {en: 'Market Cap', zh: '市值'},
    value: {en: '≈ HK$3.5T', zh: '≈ 3.5 万亿港元'},
    where: {en: 'stats column', zh: '统计数据栏'},
    what: {
      en: 'The market’s total price tag for the whole company.',
      zh: '市场给整家公司标的总价。'
    },
    how: {
      en: 'Market cap = last price × total shares outstanding ≈ 383.6 × 9.2bn ≈ HK$3.5 trillion.',
      zh: '市值 = 最新价 × 总股本 ≈ 383.6 × 92 亿 ≈ 3.5 万亿港元。'
    },
    signal: {
      en: 'Size class (mega/large/mid/small), not a buy/sell signal. Sizing matters for how much a fund can even hold.',
      zh: '它用来给股票分类（超大盘 / 大盘 / 中盘 / 小盘），不是买卖信号。市值大小会影响一只基金最多能持有多少。'
    }
  },
  {
    id: 'pe',
    label: {en: 'P/E', zh: '市盈率'},
    value: {en: '≈ 22x (illustrative)', zh: '≈ 22 倍（示意值）'},
    where: {en: 'stats column — valuation multiple', zh: '统计数据栏——估值倍数'},
    what: {
      en: 'Price-to-earnings: how many dollars of price per dollar of yearly profit.',
      zh: '市盈率 = 股价 ÷ 每股年度盈利：你为每一元的年利润付了多少元。'
    },
    how: {
      en: 'P/E = price ÷ earnings per share (trailing 12 months). Value marked illustrative — it updates with each earnings report.',
      zh: '市盈率 = 股价 ÷ 每股收益（过去 12 个月）。这里标注为示意值——它会随着每次业绩公布而更新。'
    },
    signal: {
      en: 'A valuation yardstick, never a timing signal. Compare within the same industry only.',
      zh: '它是一把衡量估值的尺子，绝不能用来判断买卖时机。而且只能拿同行业的公司来比。'
    }
  },
  {
    id: 'bidask',
    label: {en: 'Bid / Ask (5 levels)', zh: '买一–买五 / 卖一–卖五'},
    value: {en: 'bid 383.4×3 … ask 383.8×2', zh: '买 383.4×3 … 卖 383.8×2'},
    where: {en: 'the two columns mid-panel', zh: '面板中间的两栏'},
    what: {
      en: 'The order book snapshot: best 5 buy prices (bid, left) and best 5 sell prices (ask, right), each with queued volume.',
      zh: '订单簿的快照：最好的 5 个买价（买盘，在左边）和最好的 5 个卖价（卖盘，在右边），每个价格后面是排队的数量。'
    },
    how: {
      en: 'Exchanges publish the best queued orders. Bid1 is the highest price buyers offer; Ask1 the lowest sellers accept. The Ask1−Bid1 gap is the SPREAD.',
      zh: '交易所会公布排在最前面的委托。买一是买家愿意出的最高价，卖一是卖家愿意接受的最低价。卖一和买一之间的差距就叫“买卖价差”（spread）。'
    },
    signal: {
      en: 'A tight spread = liquid, cheap to trade. A deep, lopsided book hints at short-term pressure — never a guarantee.',
      zh: '价差小 = 流动性好，交易成本低。订单簿很深且一边倒，暗示短期内可能有压力——但这从来不是保证。'
    }
  },
  {
    id: 'lot',
    label: {en: 'Lot Size', zh: '每手股数'},
    value: {en: '100 shares', zh: '100 股'},
    where: {en: 'bottom of the panel', zh: '面板最下方'},
    what: {
      en: 'HK stocks trade in board lots — multiples of a fixed packet. Tencent’s lot is 100 shares.',
      zh: '港股按“每手”为单位交易——必须是一个固定包的整数倍。腾讯每手是 100 股。'
    },
    how: {
      en: 'Exchange rule per stock. Orders must be in multiples of the lot: 100, 200, 300… shares of 0700.',
      zh: '这是交易所对每只股票的规定。下单数量必须是每手股数的整数倍：0700 只能下 100 股、200 股、300 股……'
    },
    signal: {
      en: 'A practical constraint: with a ≈HK$38,360 lot value, position sizing starts at one lot.',
      zh: '这是一个实际限制：按这个价格一手约值 38,360 港元，所以仓位管理要从“一手”起步。'
    }
  }
];

export const QUIZ: TradingQuestion[] = [
  {
    q: {
      en: 'The stock closed at 383.6 with prev close 377.6. The +1.59% shown on the panel is calculated as…',
      zh: '股票收盘价是 383.6，昨收价是 377.6。面板上显示的 +1.59% 是怎么算出来的？'
    },
    options: [
      both('(383.6 − 377.6) / 377.6'),
      {
        en: '(383.6 − 376.4) / 376.4 — versus the open',
        zh: '(383.6 − 376.4) / 376.4 —— 用开盘价来算'
      },
      {en: '383.6 / 377.6, without subtracting', zh: '383.6 / 377.6，不做减法'},
      {en: 'it cannot be calculated from prices', zh: '光凭价格算不出来'}
    ],
    answer: 0,
    explain: {
      en: 'Change% always compares the LAST price with the PREVIOUS CLOSE, not the open.',
      zh: '涨跌幅永远是拿“最新价”和“昨收价”比，不是和开盘价比。'
    }
  },
  {
    q: {
      en: 'Bid1 = 383.4 and Ask1 = 383.8. A small spread between them most likely means…',
      zh: '买一是 383.4，卖一是 383.8。两者之间的价差很小，最可能说明……'
    },
    options: [
      {en: 'The stock is about to rise', zh: '这只股票马上要涨'},
      {en: 'Volume is zero', zh: '成交量为零'},
      {en: 'The exchange made an error', zh: '交易所出错了'},
      {en: 'The stock is liquid and cheap to trade', zh: '这只股票流动性好，交易成本低'}
    ],
    answer: 3,
    explain: {
      en: 'Tight spreads come from many competing orders — high liquidity, low trading cost. It says nothing about direction.',
      zh: '价差小，是因为有大量互相竞争的委托——流动性高，交易成本低。但它完全不能说明价格会往哪边走。'
    }
  },
  {
    q: {
      en: 'A stock trades 4% of its float in one day (turnover rate 4%). Compared with Tencent’s typical 0.2–0.5%, this suggests…',
      zh: '一只股票一天之内换手了 4% 的流通股（换手率 4%）。和腾讯通常 0.2–0.5% 的水平相比，这说明……'
    },
    options: [
      {en: 'The stock is guaranteed to rise', zh: '这只股票肯定会涨'},
      {en: 'A data error, always', zh: '一定是数据出错了'},
      {en: 'Unusual attention — worth checking the news', zh: '市场对它的关注不寻常——值得去查查新闻'},
      {en: 'Nothing can ever be inferred', zh: '什么都不能推断出来'}
    ],
    answer: 2,
    explain: {
      en: 'Turnover rate is an activity meter: a spike means many owners changed hands — investigate why, don’t assume direction.',
      zh: '换手率是一只活跃度温度计：突然升高说明大量股份换了主人——要去查原因，而不是想当然地判断涨跌方向。'
    }
  }
];
