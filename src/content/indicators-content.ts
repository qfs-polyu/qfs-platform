/**
 * Indicator lab teaching content — written in Chinese and English.
 * Worked-example numbers are computed at runtime from the real 0700.HK bars.
 */

import type {LocalText} from './localText';

export type IndicatorKey = 'ma' | 'boll' | 'macd' | 'kdj' | 'volume';

export type Indicator = {
  key: IndicatorKey;
  title: LocalText;
  type: LocalText;
  measures: LocalText;
  formula: LocalText[];
  signals: LocalText[];
  caveat: LocalText;
};

export const INDICATORS: Indicator[] = [
  {
    key: 'ma',
    title: {en: 'Moving Averages — MA5 / MA20 (均线)', zh: '移动平均线——MA5 / MA20（均线）'},
    type: {en: 'Trend-following (lags price)', zh: '追踪趋势型（滞后于价格）'},
    measures: {
      en: 'The average closing price over the last N days. MA5 tracks the short-term mood; MA20 the medium-term trend.',
      zh: '最近 N 天收盘价的平均值。MA5 反映短期情绪，MA20 反映中期趋势。'
    },
    formula: [
      {
        en: 'MA_N = (C1 + C2 + … + CN) / N   (C = daily close)',
        zh: 'MA_N = (C1 + C2 + … + CN) / N   （C = 每日收盘价）'
      }
    ],
    signals: [
      {
        en: 'Golden cross: short MA crosses ABOVE long MA — recent buyers are gaining strength (bullish hint).',
        zh: '金叉：短期均线从下方穿越到长期均线上方——说明近期的买方力量在增强（偏多的信号）。'
      },
      {
        en: 'Death cross: short MA crosses BELOW long MA — the opposite (bearish hint).',
        zh: '死叉：短期均线从上方跌破长期均线——意思相反（偏空的信号）。'
      },
      {
        en: 'Price riding above MA20 = uptrend discipline; breaking below it = trend warning.',
        zh: '价格一直站在 MA20 之上，说明上升趋势完好；跌破 MA20，就是趋势要小心的警示。'
      }
    ],
    caveat: {
      en: 'MAs are backward-looking: they confirm a trend after it started, and whip you around in sideways markets.',
      zh: '均线是“向后看”的：等它确认趋势时，趋势往往已经走了一段；在横盘震荡的市场里，它会来回发出假信号。'
    }
  },
  {
    key: 'boll',
    title: {en: 'Bollinger Bands — BOLL (布林带)', zh: '布林带——BOLL（Bollinger Bands）'},
    type: {en: 'Volatility envelope (mean-reversion)', zh: '波动区间型（均值回归）'},
    measures: {
      en: 'A channel around MA20: the bands widen when the market is volatile and squeeze when it goes quiet.',
      zh: '围绕 MA20 画出的一条通道：市场波动大时，上下轨会张开；市场平静时，上下轨会收窄。'
    },
    formula: [
      {en: 'Middle band = MA20', zh: '中轨 = MA20'},
      {
        en: 'Upper band = MA20 + 2 × σ   (σ = std dev of the last 20 closes)',
        zh: '上轨 = MA20 + 2 × σ   （σ = 最近 20 个收盘价的标准差）'
      },
      {en: 'Lower band = MA20 − 2 × σ', zh: '下轨 = MA20 − 2 × σ'}
    ],
    signals: [
      {
        en: 'Touching the upper band: stretched on the upside — not a sell button, but momentum is hot.',
        zh: '触及上轨：价格向上走得偏远了——不是说马上要卖，但说明上涨动能很热。'
      },
      {en: 'Touching the lower band: stretched downside.', zh: '触及下轨：价格向下跌得偏远了。'},
      {
        en: 'Band squeeze (bands narrowing): a big move is often brewing — direction unknown until the break.',
        zh: '开口收窄（上下轨越来越近）：往往在酝酿一次大行情——但方向要等突破之后才知道。'
      }
    ],
    caveat: {
      en: 'Bands tell you "unusual", not "reversal": in strong trends price can walk along the band for weeks.',
      zh: '布林带告诉你的是“不寻常”，而不是“即将反转”：在强趋势里，价格可以贴着轨道走上好几个星期。'
    }
  },
  {
    key: 'macd',
    title: {en: 'MACD (指数平滑异同均线)', zh: 'MACD（指数平滑异同移动平均线）'},
    type: {en: 'Momentum & trend confirmation', zh: '衡量动能、确认趋势型'},
    measures: {
      en: 'The gap between a fast and a slow exponential moving average — whether recent momentum agrees with the longer trend.',
      zh: '快、慢两条指数移动平均线之间的差距——用来看近期的动能和较长期的趋势是否一致。'
    },
    formula: [
      {
        en: 'DIF = EMA12 − EMA26   (EMA smooths recent prices more heavily)',
        zh: 'DIF = EMA12 − EMA26   （EMA 是指数移动平均线，越近的价格权重越大）'
      },
      {en: 'DEA = EMA9 of DIF', zh: 'DEA = DIF 的 9 日指数移动平均线'},
      {
        en: 'Histogram = 2 × (DIF − DEA)   (scaling is cosmetic; the sign is what matters)',
        zh: '柱状图（Histogram）= 2 × (DIF − DEA)   （乘 2 只是显示上更好看，关键是正负号）'
      }
    ],
    signals: [
      {
        en: 'DIF crosses above DEA (histogram turns positive): bullish momentum shift.',
        zh: 'DIF 向上穿越 DEA（柱状图由负转正）：动能转向多方。'
      },
      {en: 'DIF crosses below DEA: bearish shift.', zh: 'DIF 向下跌破 DEA：动能转向空方。'},
      {
        en: 'Histogram growing taller: the move is accelerating; shrinking toward zero: momentum fading.',
        zh: '柱状图越来越高：行情在加速；柱状图缩向零：动能正在减弱。'
      },
      {
        en: 'Price makes a new high but MACD does not ("divergence"): the trend may be running out of fuel.',
        zh: '价格创新高，MACD 却没有（叫作“背离”）：这波趋势可能后劲不足。'
      }
    ],
    caveat: {
      en: 'MACD is slow by design — great for confirmation, late for entry. Use with faster tools in a range market, it flips often.',
      zh: 'MACD 天生反应慢——很适合用来确认趋势，但用来进场会偏晚。在震荡行情里，它会频繁地来回翻转。'
    }
  },
  {
    key: 'kdj',
    title: {en: 'KDJ (随机指标)', zh: 'KDJ（随机指标）'},
    type: {en: 'Oscillator (overbought / oversold)', zh: '摆动指标（判断超买 / 超卖）'},
    measures: {
      en: 'Where the current close sits inside the recent high–low range — how stretched the short-term move is.',
      zh: '当前收盘价处在最近高低点区间的什么位置——用来看短期走势是不是走得太“过头”了。'
    },
    formula: [
      {
        en: 'RSV = (C − LowestLow9) / (HighestHigh9 − LowestLow9) × 100',
        zh: 'RSV = (C − LowestLow9) / (HighestHigh9 − LowestLow9) × 100   （C = 收盘价；LowestLow9 = 9 日最低价；HighestHigh9 = 9 日最高价）'
      },
      {
        en: 'K = 2/3 × K(prev) + 1/3 × RSV',
        zh: 'K = 2/3 × K(prev) + 1/3 × RSV   （prev 表示前一天）'
      },
      {en: 'D = 2/3 × D(prev) + 1/3 × K', zh: 'D = 2/3 × D(prev) + 1/3 × K'},
      {
        en: 'J = 3K − 2D   (the fastest, most volatile line)',
        zh: 'J = 3K − 2D   （反应最快、波动最大的一条线）'
      }
    ],
    signals: [
      {
        en: 'K/D above 80: overbought zone — rally is stretched, watch for cooling.',
        zh: 'K、D 高于 80：进入超买区——涨势已经偏热，留意会不会降温。'
      },
      {en: 'K/D below 20: oversold zone.', zh: 'K、D 低于 20：进入超卖区。'},
      {
        en: 'K crossing above D from low levels: a classic rebound hint.',
        zh: 'K 在低位向上穿越 D：经典的反弹信号。'
      },
      {
        en: 'J hitting 0 or 100: short-term extremes.',
        zh: 'J 触及 0 或 100：短期到了极端位置。'
      }
    ],
    caveat: {
      en: 'In a strong trend KDJ can stay overbought/oversold for a long time — "overbought" is not "sell".',
      zh: '在强趋势里，KDJ 可以长时间停在超买或超卖区——“超买”不等于“该卖了”。'
    }
  },
  {
    key: 'volume',
    title: {en: 'Volume (成交量)', zh: '成交量（Volume）'},
    type: {
      en: 'Confirmation (says "how much", never "which way")',
      zh: '确认型（只回答“有多少”，从不回答“往哪走”）'
    },
    measures: {
      en: 'How many shares changed hands. Volume is the conviction behind a price move.',
      zh: '一共成交了多少股。成交量是价格变动背后的“坚定程度”。'
    },
    formula: [{en: 'No formula — just the share count of the session.', zh: '没有公式——就是这段时间成交的股数。'}],
    signals: [
      {
        en: 'Move up on heavy volume: many participants agree — more trustworthy.',
        zh: '放量上涨：很多参与者都认可这个方向——更值得相信。'
      },
      {
        en: 'Move up on thin volume: fewer believers — treat with suspicion.',
        zh: '缩量上涨：相信的人不多——要多留个心眼。'
      },
      {
        en: 'Sudden volume spike after a quiet stretch (see the chart!): something changed — news, or big money.',
        zh: '沉寂一段时间后突然放量（看看图上有没有！）：有事情发生了——可能是新闻，也可能是大资金在行动。'
      }
    ],
    caveat: {
      en: 'Volume alone carries no direction. It is a lie detector for price, not a compass.',
      zh: '成交量本身不指示方向。它是价格的“测谎仪”，而不是指南针。'
    }
  }
];
