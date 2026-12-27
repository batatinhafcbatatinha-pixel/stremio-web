// Copyright (C) 2017-2026 Smart code 203358507

import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import useNow from 'stremio/common/useNow';

type Props = {
    className?: string,
    // Milliseconds left of the video.
    remaining: number | null,
};

// "Ends at 22:47", if it starts now.
const EndTime = ({ className, remaining }: Props) => {
    const { t, i18n } = useTranslation();
    const known = remaining !== null && remaining > 0;
    const now = useNow(known, 10000);
    const formatter = useMemo(() => new Intl.DateTimeFormat(i18n.language, { hour: 'numeric', minute: '2-digit' }), [i18n.language]);
    return known ? <div className={className}>{t('PLAYER_CLOCK_ENDS_AT').replace('%s', formatter.format(now + remaining))}</div> : null;
};

export default EndTime;
