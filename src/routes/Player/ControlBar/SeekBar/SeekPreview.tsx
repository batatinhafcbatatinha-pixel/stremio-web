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
};

const VIEWPORT_MARGIN = 8;

const SeekPreview = ({ x, y, label, src, loading, large }: Props) => {
    const ref = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(0);

    useLayoutEffect(() => {
        if (ref.current !== null) {
            setWidth(ref.current.offsetWidth);
        }
    }, [large]);

    const viewportWidth = window.innerWidth / getInterfaceScale();
    const half = width / 2;
    const left = width > 0 ?
        Math.min(Math.max(x, half + VIEWPORT_MARGIN), viewportWidth - half - VIEWPORT_MARGIN)
        :
        x;

    return createPortal(
        <div
            ref={ref}
            className={classnames(styles['seek-preview'], { [styles['large']]: large })}
            style={{ left: `${left}px`, top: `${y}px` }}
        >
            <div className={classnames(styles['seek-preview-frame'], { [styles['loading']]: loading })}>
                {
                    src !== null ?
                        <img className={styles['seek-preview-image']} src={src} alt={''} />
                        :
                        null
                }
            </div>
            <div className={styles['seek-preview-label']}>{label}</div>
        </div>,
        document.body
    );
};

export default SeekPreview;
