// Copyright (C) 2017-2026 Smart code 203358507

import React from 'react';
import classNames from 'classnames';
import styles from './AddonMonogram.less';

// An add-on without a logo (or whose logo no longer loads, like YouTube's):
// its initial on a colour picked from its name, instead of a generic icon
// that made every such add-on look the same.
const COLORS = ['#7b5bf5', '#e0483e', '#1f9d74', '#d38b13', '#2d7ff9', '#c2418f', '#4c8c2b'];

const colorFor = (name: string) => {
    let hash = 0;
    for (const char of name) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
    return COLORS[hash % COLORS.length];
};

type Props = { className?: string, name: string };

const AddonMonogram = ({ className, name }: Props) => {
    const initial = Array.from(name.replace(/[^\p{L}\p{N}]/gu, ''))[0]?.toUpperCase() ?? '?';
    return (
        <div className={classNames(className, styles['monogram'])} style={{ backgroundColor: colorFor(name) }} aria-hidden={'true'}>
            {initial}
        </div>
    );
};

export default AddonMonogram;
