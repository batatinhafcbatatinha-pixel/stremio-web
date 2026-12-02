// Copyright (C) 2017-2026 Smart code 203358507

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from 'stremio/components/Button';
import Image from 'stremio/components/Image';
import styles from './Similar.less';

const { similarTo } = require('stremio/common/tasteProfile');

type Item = { id: string, type: string, name: string, poster: string | null, deepLinks: { metaDetailsVideos: string, metaDetailsStreams: string | null } };

const cache = new Map<string, Item[]>();

type Props = {
    id: string,
    type: string,
};

// "More like this": same type, sharing genres, directors and cast (Cinemeta).
const Similar = ({ id, type }: Props) => {
    const { t } = useTranslation();
    const [items, setItems] = useState<Item[]>(() => cache.get(id) ?? []);

    useEffect(() => {
        if (cache.has(id)) {
            setItems(cache.get(id) ?? []);
            return undefined;
        }
        let cancelled = false;
        setItems([]);
        similarTo({ id, type }, 12).then((result: Item[]) => {
            cache.set(id, result);
            if (!cancelled) setItems(result);
        }).catch(() => null);
        return () => {
            cancelled = true;
        };
    }, [id, type]);

    if (items.length === 0) return null;

    return (
        <div className={styles['similar']}>
            <div className={styles['title']}>{t('DETAILS_SIMILAR')}</div>
            <div className={styles['items']}>
                {
                    items.map((item) => (
                        <Button key={item.id} className={styles['item']} href={item.deepLinks.metaDetailsStreams ?? item.deepLinks.metaDetailsVideos} title={item.name}>
                            <Image className={styles['poster']} src={item.poster ?? ''} alt={' '} />
                        </Button>
                    ))
                }
            </div>
        </div>
    );
};

export default Similar;
