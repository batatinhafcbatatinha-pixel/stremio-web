// Copyright (C) 2017-2026 Smart code 203358507

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import classnames from 'classnames';
import { getInterfaceScale } from 'stremio/common/interfaceScale';
import styles from './styles.less';

type Props = {
    x: number,
    y: number,
    label: string,
    time: number,
    src: string | null,
    loading: boolean,
    large?: boolean,
    // Keyboard / remote seeking: scenes before (farthest first) and after
    // (nearest first) the current one.
    before?: (Side | null)[],
    after?: (Side | null)[],
    // Strip: a click on a scene, by its place beside the current one (0).
    onSceneClick?: (offset: number) => void,
};

type Side = {
    src: string | null,
    loading: boolean,
};

const VIEWPORT_MARGIN = 8;
// Strip: how long the row takes to slide one scene over.
const SLIDE_TIME = 180;

const Frame = ({ src, loading }: { src: string | null, loading: boolean }) => (
    <div className={classnames(styles['seek-preview-frame'], { [styles['loading']]: loading })}>
        {src !== null ? <img className={styles['seek-preview-image']} src={src} alt={''} /> : null}
    </div>
);

const SeekPreview = ({ x, y, label, time, src, loading, large, before, after, onSceneClick }: Props) => {
    const ref = useRef<HTMLDivElement>(null);
    const previousTimeRef = useRef(time);
    const [width, setWidth] = useState(0);
    const strip = before !== undefined || after !== undefined;

    useLayoutEffect(() => {
        if (ref.current !== null) {
            setWidth(ref.current.offsetWidth);
        }
    }, [large, strip]);

    // Netflix style: each arrow slides the row one scene over, so the scene
    // that was beside the current one moves into the middle.
    useEffect(() => {
        const previous = previousTimeRef.current;
        previousTimeRef.current = time;
        const element = ref.current;
        if (!strip || element === null || previous === time || typeof element.animate !== 'function') return;
        const current = element.querySelector<HTMLElement>('[data-scene="0"]');
        const next = element.querySelector<HTMLElement>('[data-scene="1"]');
        // Centre to centre: one scene plus the gap.
        const distance = current !== null && next !== null ? next.offsetLeft - current.offsetLeft : 0;
        const from = time > previous ? distance : -distance;
        element.animate([
            { transform: `translate(calc(-50% + ${from}px), calc(-100% - 1rem))` },
            { transform: 'translate(-50%, calc(-100% - 1rem))' },
        ], { duration: SLIDE_TIME, easing: 'ease-out' });
    }, [time, strip]);

    const viewportWidth = window.innerWidth / getInterfaceScale();
    const half = width / 2;
    // The strip stays in the middle of the screen; a single frame follows the bar.
    const left = strip ?
        viewportWidth / 2
        :
        width > 0 ?
            Math.min(Math.max(x, half + VIEWPORT_MARGIN), viewportWidth - half - VIEWPORT_MARGIN)
            :
            x;

    // The video under the strip must not take the press (pause, speed on hold).
    const clickable = (scene: number) => strip && onSceneClick ? {
        onMouseDown: (event: React.MouseEvent) => {
            event.preventDefault();
            event.stopPropagation();
        },
        onMouseUp: (event: React.MouseEvent) => event.stopPropagation(),
        onClick: (event: React.MouseEvent) => {
            event.stopPropagation();
            onSceneClick(scene);
        },
    } : {};
    const side = (item: Side | null, scene: number) => (
        <div key={scene} data-scene={scene} {...(item !== null ? clickable(scene) : {})} className={classnames(styles['seek-preview-side'], { [styles['empty']]: item === null })}>
            {item !== null ? <Frame src={item.src} loading={item.loading} /> : null}
        </div>
    );

    return createPortal(
        <div
            ref={ref}
            className={classnames(styles['seek-preview'], { [styles['large']]: large, [styles['strip']]: strip })}
            style={{ left: `${left}px`, top: `${y}px` }}
        >
            {(before ?? []).map((item, index, list) => side(item, index - list.length))}
            <div data-scene={0} {...clickable(0)} className={styles['seek-preview-current']}>
                <Frame src={src} loading={loading} />
                {!strip ? <div className={styles['seek-preview-label']}>{label}</div> : null}
            </div>
            {(after ?? []).map((item, index) => side(item, index + 1))}
        </div>,
        document.body
    );
};

export default SeekPreview;
