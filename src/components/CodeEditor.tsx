'use client';

import {useMemo} from 'react';
import {useTranslations} from 'next-intl';
import CodeMirror from '@uiw/react-codemirror';
import {EditorState} from '@codemirror/state';
import {EditorView} from '@codemirror/view';
import {indentUnit} from '@codemirror/language';
import {python} from '@codemirror/lang-python';

type CodeEditorProps = {
  value: string;
  onChange: (value: string) => void;
};

export default function CodeEditor({value, onChange}: CodeEditorProps) {
  const t = useTranslations('editor');
  const extensions = useMemo(
    () => [
      python(),
      indentUnit.of('    '),
      EditorState.tabSize.of(4),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({
        'aria-label': t('ariaLabel'),
        autocapitalize: 'off',
        autocorrect: 'off',
        spellcheck: 'false'
      })
    ],
    [t]
  );

  return (
    <div className="bg-[#1e2530] text-sm">
      <CodeMirror
        value={value}
        onChange={onChange}
        extensions={extensions}
        theme="dark"
        height="224px"
        indentWithTab
        basicSetup={{
          lineNumbers: false,
          foldGutter: false,
          highlightActiveLineGutter: false,
          closeBrackets: true,
          indentOnInput: true,
          autocompletion: false
        }}
        style={{fontSize: '14px'}}
      />
      <p className="px-4 pb-2 text-[11px] text-white/50">{t('hint')}</p>
    </div>
  );
}
