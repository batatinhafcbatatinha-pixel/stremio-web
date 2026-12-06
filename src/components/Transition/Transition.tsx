import { cloneElement, useCallback, useEffect, useMemo, useState } from 'react';
import classNames from 'classnames';

type Props = {
    children: JSX.Element,
    when: boolean,
    name: string,
    duration?: number,
};

const Transition = ({ children, when, name, duration }: Props) => {
    const [element, setElement] = useState<HTMLElement | null>(null);
    const [mounted, setMounted] = useState(false);

    const [state, setState] = useState('enter');
    const [active, setActive] = useState(false);

    const callbackRef = useCallback((element: HTMLElement | null) => {
        setElement(element);
    }, []);

    const className = useMemo(() => {
        const animationClass = `${name}-${state}`;
        const activeClass = active ? `${name}-active` : null;

        return children && classNames(
            children.props.className,
            animationClass,
            activeClass,
        );
    }, [name, state, active, children]);

    const style = useMemo(() => {
        if (duration) return { transitionDuration: `${duration}ms` };
    }, [duration]);

    const onTransitionEnd = useCallback(() => {
        state === 'exit' && setMounted(false);
    }, [state]);

    useEffect(() => {
        setState(when ? 'enter' : 'exit');
        when && setMounted(true);
    }, [when]);

    useEffect(() => {
        const animationFrame = requestAnimationFrame(() => {
            setActive(!!element);
        });
        return () => cancelAnimationFrame(animationFrame);
    }, [element]);

    // Fallback for a missing transitionend (seen on the Samsung TV): the
    // closed menu stayed mounted, invisible, and kept taking the remote's keys.
    useEffect(() => {
        if (state !== 'exit' || !element) return;
        const seconds = (value: string) => Math.max(0, ...value.split(',').map((part) => parseFloat(part) * (part.trim().endsWith('ms') ? 0.001 : 1) || 0));
        const computed = getComputedStyle(element);
        const wait = (seconds(computed.transitionDuration) + seconds(computed.transitionDelay)) * 1000 + 150;
        const timeout = setTimeout(() => setMounted(false), wait);
        return () => clearTimeout(timeout);
    }, [state, element]);

    useEffect(() => {
        element?.addEventListener('transitionend', onTransitionEnd);
        return () => element?.removeEventListener('transitionend', onTransitionEnd);
    }, [element, onTransitionEnd]);

    return (
        mounted && cloneElement(children, {
            ref: callbackRef,
            className,
            style,
        })
    );
};

export default Transition;
