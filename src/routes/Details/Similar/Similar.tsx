// Copyright (C) 2017-2026 Smart code 203358507

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from 'stremio/components/Button';
import Image from 'stremio/components/Image';
import Icon from '@stremio/stremio-icons/react';
import styles from './Similar.less';

const { similarTo, moreFromDirector, sameFranchise } = require('stremio/common/tasteProfile');

type Item = { watched?: boolean, id: string, type: string, name: string, poster: string | null, deepLinks: { metaDetailsVideos: string, metaDetailsStreams: string | null } };
type Rows = { similar: Item[], director: string | null, byDirector: Item[], franchise: Item[] };

const EMPTY: Rows = { similar: [], director: null, byDirector: [], franchise: [] };
const cache = new Map<string, Rows>();

type Props = {
    id: string,
    type: string,
};

const Row = ({ title, items }: { title: string, items: Item[] }) => (
    <div className={styles['similar']}>
        <div className={styles['title']}>{title}</div>
        <div className={styles['items']}>
            {
                items.map((item) => (
                    <Button key={item.id} className={styles['item']} href={item.deepLinks.metaDetailsStreams ?? item.deepLinks.metaDetailsVideos} title={item.name}>
                        <Image
                            className={styles['poster']}
                            src={item.poster ?? ''}
                            alt={' '}
                            // A poster that does not load showed the browser's
                            // broken-image icon: the title's name instead.
                            renderFallback={() => <div className={styles['poster-fallback']}>{item.name}</div>}
                        />
                        {item.watched ? <div className={styles['watched']}><Icon className={styles['watched-icon']} name={'checkmark'} /></div> : null}
                    </Button>
                ))
            }
        </div>
    </div>
);

// The film's franchise (Wikidata), "More like this" (same type, shared genres, directors and cast) and the
// director's other films, from Cinemeta.
const Similar = ({ id, type }: Props) => {
    const { t, i18n } = useTranslation();
    const [rows, setRows] = useState<Rows>(() => cache.get(id) ?? EMPTY);

    useEffect(() => {
        if (cache.has(id)) {
            setRows(cache.get(id) ?? EMPTY);
            return undefined;
        }
        let cancelled = false;
        setRows(EMPTY);
        Promise.all([
            similarTo({ id, type }, 12).catch(() => []),
            moreFromDirector({ id, type }).catch(() => ({ director: null, items: [] })),
            sameFranchise({ id, type }, i18n.language).catch(() => []),
        ]).then(([similar, { director, items }, franchise]: [Item[], { director: string | null, items: Item[] }, Item[]]) => {
            const result = { similar, director, byDirector: items, franchise };
            cache.set(id, result);
            if (!cancelled) setRows(result);
        });
        return () => {
            cancelled = true;
        };
    }, [id, type]);

    return (
        <React.Fragment>
            {rows.franchise.length > 0 ? <Row title={t('DETAILS_FRANCHISE')} items={rows.franchise} /> : null}
            {rows.similar.length > 0 ? <Row title={t('DETAILS_SIMILAR')} items={rows.similar} /> : null}
            {rows.director !== null && rows.byDirector.length > 0 ? <Row title={t('DETAILS_MORE_FROM', { name: rows.director })} items={rows.byDirector} /> : null}
        </React.Fragment>
    );
};

export default Similar;
