// Copyright (C) 2017-2026 Smart code 203358507

import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import classnames from 'classnames';
import { getInterfaceScale } from 'stremio/common/interfaceScale';
import styles from './styles.less';

type Props = {
    x: number,
    y: number,
    label: string,
    src: string | null,
    loading: boolean,
    large?: boolean,
    // Scenes one step before and after (keyboard / remote seeking).
    before?: Side | null,
    after?: Side | null,
};

type Side = {
    src: string | null,
    label: string,
    loading: boolean,
};

const VIEWPORT_MARGIN = 8;

const SeekPreview = ({ x, y, label, src, loading, large, before, after }: Props) => {
    const ref = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(0);

    useLayoutEffect(() => {
        if (ref.current !== null) {
            setWidth(ref.current.offsetWidth);
        }
    }, [large, before === undefined, after === undefined]);

    const side = (item: Side | null | undefined, key: string) => (
        item === undefined ? null :
            <div key={key} className={classnames(styles['seek-preview-side'], { [styles['empty']]: item === null })}>
                {
                    item !== null ?
                        <React.Fragment>
                            <div className={classnames(styles['seek-preview-frame'], { [styles['loading']]: item.loading })}>
                                {item.src !== null ? <img className={styles['seek-preview-image']} src={item.src} alt={''} /> : null}
                            </div>
                            <div className={styles['seek-preview-label']}>{item.label}</div>
                        </React.Fragment>
                        :
                        null
                }
            </div>
    );
    const strip = before !== undefined || after !== undefined;

    const viewportWidth = window.innerWidth / getInterfaceScale();
    const half = width / 2;
    const left = width > 0 ?
        Math.min(Math.max(x, half + VIEWPORT_MARGIN), viewportWidth - half - VIEWPORT_MARGIN)
        :
        x;

    return createPortal(
        <div
            ref={ref}
            className={classnames(styles['seek-preview'], { [styles['large']]: large, [styles['strip']]: strip })}
            style={{ left: `${left}px`, top: `${y}px` }}
        >
            {side(before, 'before')}
            <div className={styles['seek-preview-current']}>
                <div className={classnames(styles['seek-preview-frame'], { [styles['loading']]: loading })}>
                    {
                        src !== null ?
                            <img className={styles['seek-preview-image']} src={src} alt={''} />
                            :
                            null
                    }
                </div>
                <div className={styles['seek-preview-label']}>{label}</div>
            </div>
            {side(after, 'after')}
        </div>,
        document.body
    );
};

export default SeekPreview;
