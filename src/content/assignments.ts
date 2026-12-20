import type {LocalText} from './localText';

export type AssignmentTest = {
  /** Stable label stored with every submission; shown to learners through `testLabel`. */
  name: string;
  code: string;
  expected: string;
};

export type AssignmentVariant = {
  id: string;
  description: LocalText;
  tests: AssignmentTest[];
};

export type Assignment = {
  id: string;
  lesson: number;
  title: LocalText;
  summary: LocalText;
  instructions: LocalText[];
  functionSignature: string;
  starter: LocalText;
  reference: string;
  reviewPath: string;
  variants: AssignmentVariant[];
};

/**
 * L1 coding assignments, written in Chinese and English.
 * Every test calls the student's function inside an isolated namespace;
 * numerical results are rounded to six decimals before comparison.
 */

/** Starter code whose only words are the task comment, in each language. */
const starterWith = (source: string, enComment: string, zhComment: string): LocalText => ({
  en: source.replace('COMMENT', `# ${enComment}`),
  zh: source.replace('COMMENT', `# ${zhComment}`),
});

export const ASSIGNMENTS: Assignment[] = [
  {
    id: 'l1-percentage-return',
    lesson: 1,
    title: {en: 'A1 · Percentage return', zh: 'A1 · 百分比收益率'},
    summary: {
      en: 'Turn an old and a new price into a percentage return.',
      zh: '用一个旧价格和一个新价格，算出百分比收益率。',
    },
    instructions: [
      {en: 'Define percentage_return(old_price, new_price).', zh: '定义函数 percentage_return(old_price, new_price)。'},
      {en: 'Return (new_price - old_price) / old_price * 100.', zh: '返回 (new_price - old_price) / old_price * 100。'},
      {
        en: 'Return a number, not a string with a % sign. Do not round inside the function.',
        zh: '返回一个数字，不要返回带 % 号的文字。函数里面不要四舍五入。',
      },
    ],
    functionSignature: 'percentage_return(old_price, new_price)',
    starter: starterWith(`def percentage_return(old_price, new_price):
    COMMENT
    pass
`, 'Write your calculation below', '在下面写出你的计算'),
    reference: `def percentage_return(old_price, new_price):
    return (new_price - old_price) / old_price * 100
`,
    reviewPath: '/learn/code/1',
    variants: [
      {
        id: 'everyday-moves',
        description: {en: 'Variant 1 · positive and negative price moves', zh: '变体 1 · 价格有涨有跌'},
        tests: [
          {name: 'Test 1', code: 'print(round(percentage_return(100, 110), 6))', expected: '10.0'},
          {name: 'Test 2', code: 'print(round(percentage_return(50, 45), 6))', expected: '-10.0'}
        ]
      },
      {
        id: 'small-and-flat',
        description: {en: 'Variant 2 · small moves and an unchanged price', zh: '变体 2 · 小幅波动和价格不变'},
        tests: [
          {name: 'Test 1', code: 'print(round(percentage_return(80, 82), 6))', expected: '2.5'},
          {name: 'Test 2', code: 'print(round(percentage_return(200, 200), 6))', expected: '0.0'}
        ]
      },
      {
        id: 'decimal-prices',
        description: {en: 'Variant 3 · decimal prices', zh: '变体 3 · 带小数的价格'},
        tests: [
          {name: 'Test 1', code: 'print(round(percentage_return(42.5, 44.625), 6))', expected: '5.0'},
          {name: 'Test 2', code: 'print(round(percentage_return(60, 57), 6))', expected: '-5.0'}
        ]
      }
    ]
  },
  {
    id: 'l1-max-drawdown',
    lesson: 2,
    title: {en: 'A2 · Maximum drawdown', zh: 'A2 · 最大回撤'},
    summary: {
      en: 'Measure the worst peak-to-trough decline in a price series.',
      zh: '算出一条价格序列里，从前面的最高点到之后最低点的最大跌幅。',
    },
    instructions: [
      {
        en: 'Define max_drawdown(prices), where prices is a list of positive numbers.',
        zh: '定义函数 max_drawdown(prices)，其中 prices 是一个都是正数的列表。',
      },
      {
        en: 'Track the highest price seen so far and each drawdown: (peak - price) / peak.',
        zh: '一路记录到目前为止的最高价，以及每一天的回撤：(peak - price) / peak。',
      },
      {
        en: 'Return the largest drawdown as a decimal: 20% is 0.20, not 20.',
        zh: '返回最大的那个回撤，用小数表示：20% 要写成 0.20，而不是 20。',
      },
    ],
    functionSignature: 'max_drawdown(prices)',
    starter: starterWith(`def max_drawdown(prices):
    peak = prices[0]
    worst = 0
    COMMENT
    pass
`, 'Loop through prices and update peak and worst', '遍历 prices，依次更新 peak 和 worst'),
    reference: `def max_drawdown(prices):
    peak = prices[0]
    worst = 0
    for price in prices:
        peak = max(peak, price)
        drawdown = (peak - price) / peak
        worst = max(worst, drawdown)
    return worst
`,
    reviewPath: '/learn/code/2',
    variants: [
      {
        id: 'recovery',
        description: {en: 'Variant 1 · a fall followed by recovery', zh: '变体 1 · 先下跌，再回升'},
        tests: [
          {name: 'Test 1', code: 'print(round(max_drawdown([100, 120, 90, 110]), 6))', expected: '0.25'},
          {name: 'Test 2', code: 'print(round(max_drawdown([50, 40, 50]), 6))', expected: '0.2'}
        ]
      },
      {
        id: 'new-peak',
        description: {
          en: 'Variant 2 · the worst fall starts at a later peak',
          zh: '变体 2 · 最大跌幅是从后面才出现的高点开始算的',
        },
        tests: [
          {name: 'Test 1', code: 'print(round(max_drawdown([100, 95, 102, 96]), 6))', expected: '0.058824'},
          {name: 'Test 2', code: 'print(round(max_drawdown([20, 25, 20, 18]), 6))', expected: '0.28'}
        ]
      },
      {
        id: 'monotonic',
        description: {en: 'Variant 3 · rising and steadily falling series', zh: '变体 3 · 一路上涨和一路下跌的序列'},
        tests: [
          {name: 'Test 1', code: 'print(round(max_drawdown([10, 11, 12]), 6))', expected: '0'},
          {name: 'Test 2', code: 'print(round(max_drawdown([80, 72, 60]), 6))', expected: '0.25'}
        ]
      }
    ]
  },
  {
    id: 'l1-classify-regime',
    lesson: 3,
    title: {en: 'A3 · Classify a market regime', zh: 'A3 · 判断市场状态'},
    summary: {
      en: 'Use inclusive thresholds to label an index return.',
      zh: '用“包含边界”的阈值，给指数收益率贴上牛市或熊市的标签。',
    },
    instructions: [
      {
        en: 'Define classify_regime(index_return). The input is a decimal return.',
        zh: '定义函数 classify_regime(index_return)。输入是一个小数形式的收益率。',
      },
      {
        en: 'Return "Bull" when index_return >= 0.20 and "Bear" when index_return <= -0.20.',
        zh: '当 index_return >= 0.20 时返回 "Bull"，当 index_return <= -0.20 时返回 "Bear"。',
      },
      {
        en: 'Otherwise return "Neutral". The boundary values +0.20 and -0.20 are included.',
        zh: '其余情况返回 "Neutral"。边界值 +0.20 和 -0.20 本身也算在内。',
      },
    ],
    functionSignature: 'classify_regime(index_return)',
    starter: starterWith(`def classify_regime(index_return):
    COMMENT
    pass
`, 'Use if / elif / else and the inclusive boundaries', '用 if / elif / else，注意边界值也要算在内'),
    reference: `def classify_regime(index_return):
    if index_return >= 0.20:
        return "Bull"
    elif index_return <= -0.20:
        return "Bear"
    else:
        return "Neutral"
`,
    reviewPath: '/learn/code/3',
    variants: [
      {
        id: 'boundaries',
        description: {en: 'Variant 1 · exact boundary values', zh: '变体 1 · 正好等于边界值'},
        tests: [
          {name: 'Test 1', code: 'print(classify_regime(0.20))', expected: 'Bull'},
          {name: 'Test 2', code: 'print(classify_regime(-0.20))', expected: 'Bear'}
        ]
      },
      {
        id: 'inside-range',
        description: {
          en: 'Variant 2 · returns inside and outside the neutral range',
          zh: '变体 2 · 落在中性区间之内和之外的收益率',
        },
        tests: [
          {name: 'Test 1', code: 'print(classify_regime(0.05))', expected: 'Neutral'},
          {name: 'Test 2', code: 'print(classify_regime(0.35))', expected: 'Bull'}
        ]
      },
      {
        id: 'near-boundaries',
        description: {en: 'Variant 3 · values just inside the boundaries', zh: '变体 3 · 刚好在边界内侧的值'},
        tests: [
          {name: 'Test 1', code: 'print(classify_regime(0.1999))', expected: 'Neutral'},
          {name: 'Test 2', code: 'print(classify_regime(-0.2001))', expected: 'Bear'}
        ]
      }
    ]
  },
  {
    id: 'l1-daily-returns',
    lesson: 4,
    title: {en: 'A4 · Vectorised daily returns', zh: 'A4 · 向量化计算日收益率'},
    summary: {
      en: 'Calculate every adjacent daily return with NumPy.',
      zh: '用 NumPy 一次算出相邻两天之间的所有日收益率。',
    },
    instructions: [
      {
        en: 'Define daily_returns(prices). Convert the input to a NumPy array of floats.',
        zh: '定义函数 daily_returns(prices)。先把输入转换成 NumPy 的浮点数数组。',
      },
      {
        en: 'Use array slicing and division, not a Python for loop: prices[1:] / prices[:-1] - 1.',
        zh: '用数组切片和除法来算，不要写 Python 的 for 循环：prices[1:] / prices[:-1] - 1。',
      },
      {
        en: 'Return the NumPy array. Its length must be one less than the input length.',
        zh: '返回这个 NumPy 数组。它的长度要比输入少 1。',
      },
    ],
    functionSignature: 'daily_returns(prices)',
    starter: starterWith(`import numpy as np

def daily_returns(prices):
    prices = np.asarray(prices, dtype=float)
    COMMENT
    pass
`, 'Use two slices of prices to calculate all returns at once', '用 prices 的两个切片，一次算出所有收益率'),
    reference: `import numpy as np

def daily_returns(prices):
    prices = np.asarray(prices, dtype=float)
    return prices[1:] / prices[:-1] - 1
`,
    reviewPath: '/learn/code/4',
    variants: [
      {
        id: 'basic-series',
        description: {en: 'Variant 1 · basic price series', zh: '变体 1 · 基础价格序列'},
        tests: [
          {name: 'Test 1', code: 'print(np.round(daily_returns([100, 105, 94.5]), 6).tolist())', expected: '[0.05, -0.1]'},
          {name: 'Test 2', code: 'print(np.round(daily_returns([50, 55, 44]), 6).tolist())', expected: '[0.1, -0.2]'}
        ]
      },
      {
        id: 'zero-and-positive',
        description: {en: 'Variant 2 · unchanged and rising prices', zh: '变体 2 · 价格不变和上涨'},
        tests: [
          {name: 'Test 1', code: 'print(np.round(daily_returns([10, 10, 12]), 6).tolist())', expected: '[0.0, 0.2]'},
          {name: 'Test 2', code: 'print(np.round(daily_returns([20, 22, 24.2]), 6).tolist())', expected: '[0.1, 0.1]'}
        ]
      },
      {
        id: 'decimal-series',
        description: {en: 'Variant 3 · decimal prices and a decline', zh: '变体 3 · 带小数的价格和一次下跌'},
        tests: [
          {name: 'Test 1', code: 'print(np.round(daily_returns([80, 88, 70.4]), 6).tolist())', expected: '[0.1, -0.2]'},
          {name: 'Test 2', code: 'print(np.round(daily_returns([100, 102, 103.02]), 6).tolist())', expected: '[0.02, 0.01]'}
        ]
      }
    ]
  },
  {
    id: 'l1-annualized-volatility',
    lesson: 5,
    title: {en: 'A5 · Annualised volatility', zh: 'A5 · 年化波动率'},
    summary: {
      en: 'Combine daily returns, sample standard deviation and annualisation.',
      zh: '把日收益率、样本标准差和年化这三个步骤连起来。',
    },
    instructions: [
      {
        en: 'Define annualized_volatility(prices). Use pandas and at least three prices.',
        zh: '定义函数 annualized_volatility(prices)。使用 pandas，价格至少要有 3 个。',
      },
      {
        en: 'Calculate percentage changes with pd.Series(prices).pct_change().dropna().',
        zh: '用 pd.Series(prices).pct_change().dropna() 计算百分比变化。',
      },
      {
        en: 'Return the sample standard deviation (ddof=1) multiplied by 252 ** 0.5.',
        zh: '返回样本标准差（ddof=1）乘以 252 ** 0.5。',
      },
    ],
    functionSignature: 'annualized_volatility(prices)',
    starter: starterWith(`import pandas as pd

def annualized_volatility(prices):
    returns = pd.Series(prices).pct_change().dropna()
    COMMENT
    pass
`, 'Annualise the sample standard deviation of returns', '把收益率的样本标准差换算成年的'),
    reference: `import pandas as pd

def annualized_volatility(prices):
    returns = pd.Series(prices).pct_change().dropna()
    return returns.std() * 252 ** 0.5
`,
    reviewPath: '/learn/code/5',
    variants: [
      {
        id: 'symmetric-ten',
        description: {en: 'Variant 1 · symmetric 10% daily moves', zh: '变体 1 · 每天涨跌都是 10%'},
        tests: [
          {name: 'Test 1', code: 'print(round(annualized_volatility([100, 110, 99]), 6))', expected: '2.244994'},
          {name: 'Test 2', code: 'print(round(annualized_volatility([100, 90, 99]), 6))', expected: '2.244994'}
        ]
      },
      {
        id: 'mixed-moves',
        description: {en: 'Variant 2 · mixed 5% and 10% moves', zh: '变体 2 · 5% 和 10% 的涨跌交替出现'},
        tests: [
          {name: 'Test 1', code: 'print(round(annualized_volatility([100, 105, 94.5, 103.95]), 6))', expected: '1.652271'},
          {name: 'Test 2', code: 'print(round(annualized_volatility([100, 95, 104.5, 94.05]), 6))', expected: '1.652271'}
        ]
      },
      {
        id: 'repeated-moves',
        description: {en: 'Variant 3 · repeated rises followed by a fall', zh: '变体 3 · 连续上涨之后出现一次下跌'},
        tests: [
          {name: 'Test 1', code: 'print(round(annualized_volatility([100, 110, 121, 108.9]), 6))', expected: '1.83303'},
          {name: 'Test 2', code: 'print(round(annualized_volatility([100, 90, 81, 89.1]), 6))', expected: '1.83303'}
        ]
      }
    ]
  }
];

export function getAssignment(id: string): Assignment | undefined {
  return ASSIGNMENTS.find((assignment) => assignment.id === id);
}
