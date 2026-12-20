// Copyright (C) 2017-2026 Smart code 203358507

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import classNames from 'classnames';
import { useCore } from 'stremio/core';
import Image from 'stremio/components/Image';
import useRouteFocused, { useRouteActive } from 'stremio/common/useRouteFocused';
import useMediaQuery from 'stremio/common/useMediaQuery';
import { isTV } from 'stremio/common/Platform/device';
import screenSizes from 'stremio/common/screen-sizes.less';
import useCarousel from './useCarousel';
import useSpotlightSwipe from './useSpotlightSwipe';
import Slide from './Slide';
import Pager from './Pager';
import styles from './Spotlight.less';

const { sized } = require('stremio/common/tvImageSize');
const { loadAnimations } = require('stremio/common/animations');

type Props = {
    className?: string,
    items: MetaItemPreviewCatalogsWithExtra[],
    sentinelRef?: React.Ref<HTMLDivElement>,
    // A focused title in the rows shows its own backdrop: the highlight's
    // picture fades out so only one picture is behind the rows.
    artHidden?: boolean,
};

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const MOBILE_QUERY = `(max-width: ${screenSizes.xxsmall})`;

const renderNothing = () => null;

const Spotlight = ({ className, items, sentinelRef, artHidden = false }: Props) => {
    const { t } = useTranslation();
    const core = useCore();
    const id = useId();
    const sectionRef = useRef<HTMLElement>(null);
    const routeActive = useRouteActive();
    const routeFocused = useRouteFocused();
    const isMobile = useMediaQuery(MOBILE_QUERY);
    const [reducedMotion] = useState(() => window.matchMedia(REDUCED_MOTION_QUERY).matches || !loadAnimations(isTV));
    const ids = useMemo(() => items.map((item) => item.id), [items]);
    const { index, direction, paused, shown, go, togglePaused } = useCarousel(ids, reducedMotion);
    const onPrevious = () => go(index - 1);
    const onNext = () => go(index + 1);
    const [inRows, setInRows] = useState(false);
    // TV: no slide changes while browsing the rows: each one cross-faded and
    // zoomed a full-screen picture under the arrow presses.
    const stopped = paused || isMobile || !routeActive || inRows;

    // TV: once the rows are scrolled into view the highlight's text and
    // buttons fade out and its picture stays as the background (as on
    // Netflix), instead of being cut under the top bar.
    useEffect(() => {
        const section = sectionRef.current;
        const scroller = section?.parentElement;
        if (!isTV || !section || !scroller) return;
        const onScroll = () => setInRows(scroller.scrollTop > 8);
        // Focus coming up from the rows scrolls the page back to the top so
        // the highlight shows again. Chrome 120 did it from scroll-margin-top;
        // Chrome 94 (LG) ignores it on focus and left the highlight invisible
        // around a focused Watch button.
        const onFocusIn = () => {
            if (scroller.scrollTop > 0) scroller.scrollTo({ top: 0 });
        };
        onScroll();
        scroller.addEventListener('scroll', onScroll, { passive: true });
        section.addEventListener('focusin', onFocusIn);
        return () => {
            scroller.removeEventListener('scroll', onScroll);
            section.removeEventListener('focusin', onFocusIn);
        };
    }, []);

    // TV: while the highlight is faded out (rows in view), Left/Right from a
    // short row (one poster) found nothing beside it and jumped to the
    // invisible Trailer button above. Up still reaches it and brings it back.
    useEffect(() => {
        const section = sectionRef.current;
        if (!isTV || !inRows || !section) return;
        const onBeforeFocus = (event: Event) => {
            const dir = (event as CustomEvent<{ dir?: string }>).detail?.dir;
            if (dir === 'left' || dir === 'right') event.preventDefault();
        };
        section.addEventListener('navbeforefocus', onBeforeFocus);
        return () => section.removeEventListener('navbeforefocus', onBeforeFocus);
    }, [inRows]);

    // TV: Down from the top bar goes to the highlight's Watch button. The
    // arrow geometry alone picked the first poster row when the search box
    // was to the right of the title, so the highlight was skipped.
    useEffect(() => {
        if (!isTV || !routeActive) return;
        const onKeyDown = (event: KeyboardEvent) => {
            const section = sectionRef.current;
            const focused = document.activeElement;
            if (event.key !== 'ArrowDown' || !section || !(focused instanceof HTMLElement) || !focused.closest('[data-top-bar]')) return;
            if (section.getBoundingClientRect().bottom <= 0) return;
            const watch = section.querySelector<HTMLElement>('[aria-hidden="false"] [data-spotlight-action]');
            if (!watch) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            watch.focus();
        };
        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
    }, [routeActive]);

    useSpotlightSwipe({ sectionRef, enabled: items.length > 1 && routeFocused, onPrevious, onNext });

    const onToggleLibrary = (item: MetaItemPreviewCatalogsWithExtra) => {
        core.transport.dispatch({
            action: 'Ctx',
            args: item.inLibrary ?
                { action: 'RemoveFromLibrary', args: item.id }
                :
                { action: 'AddToLibrary', args: item }
        });
    };

    return (
        <section
            ref={sectionRef}
            className={classNames(className, styles['spotlight'], { [styles['in-rows']]: inRows, [styles['art-hidden']]: artHidden && inRows })}
            aria-roledescription={'carousel'}
            aria-label={t('BOARD_SPOTLIGHT')}
        >
            <div className={styles['art']} aria-hidden={'true'}>
                {
                    items.map((item, slide) => (
                        shown.has(item.id) ?
                            <div key={item.id} className={classNames(styles['backdrop'], { [styles['on']]: slide === index })}>
                                <Image className={styles['image']} src={sized(item.background ?? undefined, 'background', isTV)} alt={''} renderFallback={renderNothing} />
                            </div>
                            :
                            null
                    ))
                }
                <div className={styles['scrim']} />
            </div>
            {
                items.map((item, slide) => (
                    <Slide
                        key={item.id}
                        id={`${id}-${slide}`}
                        item={item}
                        active={slide === index}
                        direction={direction}
                        onToggleLibrary={onToggleLibrary}
                    />
                ))
            }
            {
                items.length > 1 ?
                    <Pager
                        className={styles['pager']}
                        id={id}
                        labels={items.map(({ name }) => name)}
                        index={index}
                        stopped={stopped}
                        onSelect={go}
                        onPrevious={onPrevious}
                        onNext={onNext}
                        onTogglePause={togglePaused}
                    />
                    :
                    null
            }
            <div ref={sentinelRef} className={styles['sentinel']} aria-hidden={'true'} />
        </section>
    );
};

export default Spotlight;
