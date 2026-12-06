// Copyright (C) 2017-2026 Smart code 203358507

import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePlatform } from 'stremio/common';
import { MultiselectMenu } from 'stremio/components';
import { Group, Row } from '../components';
import styles from './Device.less';

const { detectCapabilities } = require('stremio/common/sourceIntelligence');
const { MODES, loadHdrMode, saveHdrMode } = require('stremio/common/hdrMode');
const { MODES: ANIME4K_MODES, loadAnime4kMode, saveAnime4kMode, anime4kModeLabel } = require('stremio/common/anime4k');
const { anime4kWebSupported } = require('stremio/common/anime4kWeb');
const { isTV } = require('stremio/common/Platform/device');

type Status = 'direct' | 'converted' | 'tonemap' | 'unsupported';

const FORMATS: { key: string, label: string, kind: 'video' | 'audio' | 'hdr' }[] = [
    { key: 'avc', label: 'H.264 (AVC)', kind: 'video' },
    { key: 'hevc', label: 'H.265 (HEVC)', kind: 'video' },
    { key: 'av1', label: 'AV1', kind: 'video' },
    { key: 'vp9', label: 'VP9', kind: 'video' },
    { key: 'hdr', label: 'HDR10 / HLG', kind: 'hdr' },
    { key: 'dv', label: 'Dolby Vision', kind: 'hdr' },
    { key: 'ac3', label: 'Dolby Digital (AC-3)', kind: 'audio' },
    { key: 'eac3', label: 'Dolby Digital Plus (E-AC-3)', kind: 'audio' },
    { key: 'dts', label: 'DTS / DTS-HD', kind: 'audio' },
    { key: 'truehd', label: 'Dolby TrueHD / Atmos', kind: 'audio' },
];

// What this device decodes itself; the rest needs the streaming server
// (video transcoding / audio conversion) or loses HDR.
const Compatibility = () => {
    const { t } = useTranslation();
    const { shell } = usePlatform();
    const caps = useMemo(() => detectCapabilities(), []);

    const statusOf = (key: string, kind: string): Status => {
        // The desktop app plays through mpv, which decodes everything.
        if (shell.active || caps[key]) return 'direct';
        if (kind === 'hdr') return 'tonemap';
        return 'converted';
    };

    const [hdrMode, setHdrMode] = useState<string>(loadHdrMode);
    const hdrSelect = {
        options: MODES.map((mode: string) => ({ value: mode, label: t(`HDR_MODE_${mode.toUpperCase()}`) })),
        value: hdrMode,
        title: () => t(`HDR_MODE_${hdrMode.toUpperCase()}`),
        onSelect: (value: string) => {
            saveHdrMode(value);
            setHdrMode(value);
        },
    };

    const [anime4kMode, setAnime4kMode] = useState<string>(loadAnime4kMode);
    const anime4kSelect = {
        options: ANIME4K_MODES.map((mode: string) => ({ value: mode, label: t(anime4kModeLabel(mode)) })),
        value: anime4kMode,
        title: () => t(anime4kModeLabel(anime4kMode)),
        onSelect: (value: string) => {
            saveAnime4kMode(value);
            setAnime4kMode(value);
        },
    };

    // Desktop app: mpv. Browser: WebGL2 over the video. TVs: no.
    const anime4kInMpv = shell.active && shell.capabilities.anime4k;
    const anime4kInBrowser = useMemo(() => !shell.active && !isTV && anime4kWebSupported(), [shell.active]);

    return (
        <React.Fragment>
            {
                anime4kInMpv || anime4kInBrowser ?
                    <Group title={t('ANIME4K_TITLE')} description={anime4kInMpv ? t('ANIME4K_DESC') : `${t('ANIME4K_DESC')} ${t('ANIME4K_WEB_DESC')}`}>
                        <Row rowId={'anime4k'} label={t('ANIME4K_TITLE')} control={'wide'}>
                            <MultiselectMenu className={'multiselect'} portal={true} {...anime4kSelect} />
                        </Row>
                    </Group>
                    :
                    null
            }
            <Group title={t('HDR_MODE_TITLE')} description={shell.active ? t('HDR_MODE_DESC_DESKTOP') : t('HDR_MODE_DESC_NATIVE_ONLY')}>
                <Row rowId={'hdrMode'} label={t('HDR_MODE_TITLE')} control={'wide'}>
                    <MultiselectMenu className={'multiselect'} portal={true} {...hdrSelect} disabled={!shell.active} />
                </Row>
            </Group>
            <Group title={t('COMPAT_TITLE')} description={t('COMPAT_DESCRIPTION')}>
                {
                    FORMATS.map(({ key, label, kind }) => {
                        const status = statusOf(key, kind);
                        return (
                            <Row key={key} rowId={`compat-${key}`} label={label}>
                                <div className={`${styles['compat-status']} ${styles[`compat-${status}`]}`}>
                                    {t(`COMPAT_STATUS_${status.toUpperCase()}`)}
                                </div>
                            </Row>
                        );
                    })
                }
            </Group>
        </React.Fragment>
    );
};

export default Compatibility;
