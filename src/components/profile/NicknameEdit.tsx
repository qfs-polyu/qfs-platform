'use client';

import {useState, type KeyboardEvent} from 'react';
import {useTranslations} from 'next-intl';
import {cleanNickname, NICKNAME_MAX} from '@/lib/profile';

/**
 * The nickname, edited in place: Enter saves, Esc cancels. The page it sits on
 * brings the look of its own input and buttons.
 */
export default function NicknameEdit({
  initial,
  onSave,
  onClose,
  inputClass,
  saveClass,
  cancelClass,
  errorClass
}: {
  initial: string;
  onSave: (nick: string) => Promise<boolean>;
  onClose: () => void;
  inputClass: string;
  saveClass: string;
  cancelClass: string;
  errorClass: string;
}) {
  const t = useTranslations('profile');
  const [value, setValue] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const ready = cleanNickname(value) !== null;

  const submit = async () => {
    const nick = cleanNickname(value);
    if (!nick || busy) return;
    setBusy(true);
    const ok = await onSave(nick).catch(() => false);
    setBusy(false);
    if (ok) onClose();
    else setFailed(true);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      void submit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <span className="nick-box">
      <input
        type="text"
        className={inputClass}
        value={value}
        maxLength={NICKNAME_MAX}
        autoFocus
        aria-label={t('label')}
        aria-invalid={!ready}
        placeholder={t('ph')}
        onChange={(e) => {
          setValue(e.target.value);
          setFailed(false);
        }}
        onKeyDown={onKey}
      />
      <button type="button" className={saveClass} disabled={!ready || busy} onClick={() => void submit()}>
        {t('save')}
      </button>
      <button type="button" className={cancelClass} onClick={onClose}>
        {t('cancel')}
      </button>
      {!ready && (
        <span className={errorClass} role="alert">
          {t('invalid', {max: NICKNAME_MAX})}
        </span>
      )}
      {failed && (
        <span className={errorClass} role="alert">
          {t('failed')}
        </span>
      )}
    </span>
  );
}
