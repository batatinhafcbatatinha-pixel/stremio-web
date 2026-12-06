// Copyright (C) 2017-2023 Smart code 203358507

import React, { useCallback, useState } from 'react';
import { isTV } from 'stremio/common/Platform/device';

const { sized } = require('stremio/common/tvImageSize');

type Props = React.ImgHTMLAttributes<HTMLImageElement> & {
    className?: string,
    src?: string,
    alt?: string,
    fallbackSrc?: string,
    renderFallback?: () => React.ReactNode,
    onError?: (event: React.SyntheticEvent<HTMLImageElement>) => void,
};

const ImageContent = ({ className, src, alt, fallbackSrc, renderFallback, ...props }: Props) => {
    const [broken, setBroken] = useState(false);
    const onError = useCallback((event: React.SyntheticEvent<HTMLImageElement>) => {
        if (typeof props.onError === 'function') {
            props.onError(event);
        }

        setBroken(true);
    }, [props.onError]);

    return (broken || typeof src !== 'string' || src.length === 0) && (typeof renderFallback === 'function' || typeof fallbackSrc === 'string') ?
        typeof renderFallback === 'function' ?
            renderFallback()
            :
            <img {...props} className={className} src={fallbackSrc} alt={alt} loading='lazy'/>
        :
        <img {...props} className={className} src={src} alt={alt} loading='lazy' onError={onError} />;
};

// TV: TMDB pictures no larger than the screen draws them (originals are up to
// 4K and the Samsung decodes them on the CPU: the title page stayed black for
// 20 s), decoded off the main thread.
const Image = (props: Props) => {
    const src = isTV ? sized(props.src, 'background', true) : props.src;
    return <ImageContent key={src} decoding={'async'} {...props} src={src} />;
};

export default Image;
