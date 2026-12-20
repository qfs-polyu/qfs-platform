/** Candle reader teaching content — written in Chinese and English. */

import type {LocalText} from './localText';
import type {TradingQuestion} from './foundations-content';

export type Concept = {key: string; title: LocalText; desc: LocalText};

export const CONCEPTS: Concept[] = [
  {
    key: 'body',
    title: {en: 'Body (实体)', zh: '实体（Body）'},
    desc: {
      en: 'The rectangle between the opening and closing price. Its length shows how far buyers and sellers pushed price during the session.',
      zh: '开盘价和收盘价之间的长方形。它的长短反映出这段时间里买卖双方把价格推了多远。'
    }
  },
  {
    key: 'wick',
    title: {en: 'Wicks / Shadows (影线)', zh: '影线（Wicks）'},
    desc: {
      en: 'The thin lines sticking out of the body record the extreme prices of the session. A long wick means price travelled far in that direction and then came back.',
      zh: '从实体两头伸出来的细线，记录了这段时间里的最高价和最低价。影线很长，说明价格曾经朝那个方向走得很远，后来又回来了。'
    }
  },
  {
    key: 'volume',
    title: {en: 'Volume (成交量)', zh: '成交量（Volume）'},
    desc: {
      en: 'The bars at the bottom count shares traded each day. A move on high volume carries more information — more real money participated in it.',
      zh: '图下方的柱子统计每天成交了多少股。成交量大时的价格变动更有参考价值——因为有更多真金白银参与其中。'
    }
  }
];

export const QUIZ: TradingQuestion[] = [
  {
    q: {
      en: 'A green candle on this chart tells you that, during that session…',
      zh: '在这张图上，一根绿色的 K 线说明这段时间里……'
    },
    options: [
      {en: 'The opening price ended above the closing price', zh: '开盘价高于收盘价'},
      {en: 'The closing price ended above the opening price', zh: '收盘价高于开盘价'},
      {en: 'The stock paid a dividend', zh: '这只股票派了股息'},
      {en: 'Trading was suspended', zh: '当天停牌'}
    ],
    answer: 1,
    explain: {
      en: 'Green = close above open: buyers finished the session ahead.',
      zh: '绿色表示收盘价高于开盘价：买方在这段时间里占了上风。'
    }
  },
  {
    q: {
      en: 'A candle with a very long lower wick and a small body near the top suggests that during the session…',
      zh: '一根 K 线的下影线很长、实体很小且靠近顶部，这说明这段时间里……'
    },
    options: [
      {en: 'The price barely moved', zh: '价格几乎没动'},
      {en: 'The stock never traded', zh: '这只股票没有成交'},
      {
        en: 'Sellers pushed the price far down, but buyers pulled it back before the close',
        zh: '卖方把价格压低了很多，但买方在收盘前把它拉了回来'
      },
      {en: 'The volume was zero', zh: '成交量为零'}
    ],
    answer: 2,
    explain: {
      en: 'The low sits far below where the bar closed: price fell hard intraday and then recovered.',
      zh: '最低价远远低于收盘价：价格在盘中大幅下跌，随后又回升了。'
    }
  },
  {
    q: {
      en: 'Compared with a quiet day, a big price move on very high volume is generally…',
      zh: '和平淡的交易日相比，成交量很大时出现的大幅价格变动通常……'
    },
    options: [
      {en: 'Less meaningful, because it is random', zh: '更没有意义，因为它是随机的'},
      {en: 'Meaningless without a news article', zh: '没有新闻的话就没有意义'},
      {en: 'Impossible in real markets', zh: '在真实市场里不可能发生'},
      {
        en: 'More meaningful, because more participants acted on it',
        zh: '更有意义，因为有更多参与者用真金白银投了票'
      }
    ],
    answer: 3,
    explain: {
      en: 'High volume means conviction — many buyers and sellers agreed on the new price.',
      zh: '成交量大说明市场很坚定——大量买家和卖家都认可了这个新价格。'
    }
  }
];
