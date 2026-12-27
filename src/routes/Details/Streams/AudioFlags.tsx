// Copyright (C) 2017-2026 Smart code 203358507

import React from 'react';
import styles from './AudioFlags.less';

// Drawn: neither Windows nor the TVs have the flags among their letters.
const pictures = (require as any).context('/assets/images/flags', false, /\.svg$/);
const FLAGS = new Map<string, string>(pictures.keys().map((key: string) => [key.slice(key.lastIndexOf('/') + 1, -4), pictures(key)]));
const MOST = 4;

const languageName = (code: string, interfaceLanguage: string): string => {
    try {
        return new Intl.DisplayNames([interfaceLanguage], { type: 'language' }).of(code) ?? code;
    } catch {
        return code;
    }
};

type Props = {
    languages: string[],
    interfaceLanguage: string,
};

// The languages a source is heard in (audioLanguages.js).
const AudioFlags = ({ languages, interfaceLanguage }: Props) => (
    <div className={styles['flags']}>
        {languages.slice(0, MOST).map((language) => {
            const name = languageName(language, interfaceLanguage);
            const src = FLAGS.get(language);
            return typeof src === 'string' ?
                <img key={language} className={styles['flag']} src={src} alt={name} title={name} />
                :
                <span key={language} className={styles['code']} title={name}>{language}</span>;
        })}
        {languages.length > MOST ? <span className={styles['code']}>+{languages.length - MOST}</span> : null}
    </div>
);

export default AudioFlags;
