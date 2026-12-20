/** Text a learner reads, written once for each language. */
export type LocalText = {en: string; zh: string};

/** The version of `value` written for the reader's language. */
export function text(value: LocalText, locale: string): string {
  return locale === 'zh' ? value.zh : value.en;
}
