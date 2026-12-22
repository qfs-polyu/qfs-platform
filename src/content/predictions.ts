import type {LocalText} from './localText';

/**
 * The question that opens each coding lesson: the learner commits to a guess
 * before reading on. Nothing here is graded. Every choice gets a nudge that
 * asks for the next move instead of saying right or wrong, and the question
 * uses numbers different from the task's.
 */

export type Prediction = {
  /** English title of the step it belongs to; checked by the language audit, never shown. */
  stepTitle: string;
  question: LocalText;
  options: {label: LocalText; reply: LocalText}[];
};

const choice = (en: string, zh: string, replyEn: string, replyZh: string) => ({
  label: {en, zh},
  reply: {en: replyEn, zh: replyZh}
});

export const PREDICTIONS: Record<string, Prediction> = {
  '1-1': {
    stepTitle: 'Say something',
    question: {
      en: 'A program has two print lines, one under the other. When it runs, how many lines appear on screen?',
      zh: '程序里连着写了两行 print，运行后屏幕上会出现几行字？'
    },
    options: [
      choice(
        'One line, the two run together',
        '一行，两句连在一起',
        'Fair — the two lines are written next to each other. Think: when the second print starts, does it begin on a new line? Run the example and count.',
        '有道理，两行代码确实挨着写。想一想：第二个 print 开始工作时，会不会另起一行？运行示例，数一数。'
      ),
      choice(
        'Two lines',
        '两行',
        'You expect each print to own a line. Run the example and watch where the line break happens.',
        '你猜每行 print 管自己的一行。运行示例，留意换行是在哪里发生的。'
      ),
      choice(
        'An error',
        '会报错',
        'It is normal to worry about errors. Check that the brackets and quotes after print come in pairs, then run the example to see.',
        '担心程序出错很正常。先看看 print 后面的括号和引号是不是都成对，再运行示例验证。'
      )
    ]
  },
  '2-1': {
    stepTitle: 'A price series',
    question: {
      en: 'Four closing prices go into a list, and the list is printed. What appears on screen?',
      zh: '把四个收盘价放进一个列表，再用 print 打印它。屏幕上会显示什么？'
    },
    options: [
      choice(
        'Only the first price',
        '只显示第一个价格',
        'Many tools hand back one value at a time. Run the example and see whether print takes the whole series or a single item.',
        '很多工具一次只给出一个值。运行示例，看看 print 是把整串都拿出来，还是只拿一个。'
      ),
      choice(
        'All four prices, inside square brackets',
        '四个价格都显示，外面带着方括号',
        'Run the example and look at what surrounds the numbers on screen.',
        '运行示例，看看屏幕上数字的外面还围着什么。'
      ),
      choice(
        'An error, because print takes only one number',
        '报错，因为 print 只能打印一个数',
        'Try it: put a list inside print in the example and read what comes out.',
        '试一试：在示例里把一个列表放进 print，读一读输出。'
      )
    ]
  },
  '3-1': {
    stepTitle: 'Why functions?',
    question: {
      en: 'Once square is defined, what does square(3) amount to inside a program?',
      zh: '定义好 square 以后，程序里写 square(3)，它相当于什么？'
    },
    options: [
      choice(
        'The piece of text square(3)',
        '一段文字 square(3)',
        'Run the example. Inside print, what actually comes out at the end?',
        '运行示例。print 的括号里，最后出现的到底是什么？'
      ),
      choice(
        'A number, 9',
        '一个数，9',
        'Run the example to see it. Then think: which line hands that number back?',
        '运行示例看看。再想一想：是哪一行把这个数交回来的？'
      ),
      choice(
        'A command that waits to run later',
        '一条要等以后才执行的命令',
        'Look at the line that calls square in the example, then at the output. Did it already run?',
        '看示例里调用 square 的那一行，再看输出。它是不是已经执行过了？'
      )
    ]
  },
  '4-1': {
    stepTitle: 'From list to array',
    question: {
      en: 'After a list becomes a NumPy array, what does Python answer when type() asks what it is?',
      zh: '一个列表变成 NumPy 数组后，用 type() 去问它，Python 会怎么回答？'
    },
    options: [
      choice(
        'Still a list, only renamed',
        '还是 list，只是换了个叫法',
        'Run the example and read the answer that type() gives.',
        '运行示例，读一读 type() 给出的回答。'
      ),
      choice(
        'numpy.ndarray, a new type',
        'numpy.ndarray，一种新的类型',
        'Run the example to check. Then think: why would a new type be worth the trouble?',
        '运行示例核对。再想一想：多出一个新类型，有什么好处？'
      ),
      choice(
        'An error',
        '会报错',
        'Check the example from the top: which line has to succeed before type() can answer?',
        '从上往下看示例：哪一行先成功，type() 才能有回答？'
      )
    ]
  },
  '5-1': {
    stepTitle: 'Series — labelled values',
    question: {
      en: 'A column of values carries the labels a and b. To fetch the value in slot b, what goes inside the brackets?',
      zh: '一列数值贴上了标签 a、b。想取出 b 那一格的值，方括号里该写什么？'
    },
    options: [
      choice(
        'The number 1, because it is the second slot',
        '数字 1，因为它是第二格',
        'Positions still work. Run the example and see what it uses instead of a position.',
        '按位置取也行得通。运行示例，看看它用的是位置还是别的什么。'
      ),
      choice(
        'The letter b in quotes',
        '带引号的 b',
        'Run the example and watch the line that selects the value.',
        '运行示例，留意取值的那一行。'
      ),
      choice(
        'The letter b without quotes',
        '不带引号的 b',
        'Without quotes, what does Python take b for? Compare the example line with and without them.',
        '不加引号时，Python 会把 b 当成什么？把示例那一行加上引号、去掉引号各试一次。'
      )
    ]
  },
  '6-1': {
    stepTitle: 'A real calendar index',
    question: {
      en: 'Once text like 2024-01-02 becomes a real date, what do sorting and slicing follow?',
      zh: '把 2024-01-02 这样的文字变成真正的日期以后，排序和切片会按什么来？'
    },
    options: [
      choice(
        'The order of the text, as before',
        '按文字的先后顺序，和原来一样',
        'Last lesson the weekday names sorted as text: Fri landed before Mon. Think what real dates change.',
        '上一课的星期几按文字排序会乱：Fri 排到了 Mon 前面。想一想，变成真正的日期后哪里不一样了。'
      ),
      choice(
        'The order of the calendar',
        '按日历上的先后',
        'Run the example. Look at the date labels it prints and picture them on a calendar.',
        '运行示例。看看打印出来的日期标签，在脑中把它们放到日历上。'
      ),
      choice(
        'The size of the prices',
        '按价格高低',
        'Sorting by price would move the dates around. Would the price still belong to its day?',
        '按价格排序会把日期打乱。这样一来，价格还对得上它自己的那一天吗？'
      )
    ]
  },
  '7-1': {
    stepTitle: 'From timestamps to month labels',
    question: {
      en: 'A table has three rows dated 31 March, 1 April and 2 April. After each row gets its month, how many different months appear?',
      zh: '一张表有三行，日期分别是 3 月 31 日、4 月 1 日、4 月 2 日。给每行标上月份后，一共会出现几个不同的月份？'
    },
    options: [
      choice(
        'One',
        '1 个',
        'The three dates are close together. Look again at what 31 March and 1 April step across.',
        '三个日期确实挨得很近。再看一眼，3 月 31 日和 4 月 1 日之间跨过了什么。'
      ),
      choice(
        'Two',
        '2 个',
        'You spotted the change of month. Run the example and look at what a month label reads like.',
        '你注意到了跨月。运行示例，看看标出来的月份长什么样。'
      ),
      choice(
        'Three',
        '3 个',
        'Every row gets a label, but will the labels all read differently?',
        '每一行都会有一个标签，但标出来的字会各不相同吗？'
      )
    ]
  },
  '8-1': {
    stepTitle: 'Signals are targets; execution comes next bar',
    question: {
      en: "Only after today's close do you notice the averages gave a buy signal. Buying at today's close, which move can the position earn first?",
      zh: '今天收盘以后，你才发现均线发出了买入信号。按今天收盘价买进去，最早能赚到哪一段的涨跌？'
    },
    options: [
      choice(
        "The move from yesterday's close to today's close",
        '从昨天收盘到今天收盘这一段',
        "Put yourself back at yesterday's close. Could you see today's close price then?",
        '把自己放回昨天收盘那一刻。那时你看到今天的收盘价了吗？'
      ),
      choice(
        "The move from today's close to the next close",
        '从今天收盘到下一天收盘这一段',
        'The signal only arrives after the close, so the moves after it are what it can earn. Run the example and see how many days later the 1 appears in held than in target.',
        '信号要收盘以后才到手，之后的涨跌才轮得到它。运行示例，看 held 里的 1 比 target 晚了几天。'
      ),
      choice(
        'Both',
        '两段都能赚到',
        'In one of the two moves you do not yet know whether the signal will appear.',
        '其中有一段里，你还不知道信号会不会出现。'
      )
    ]
  }
};
