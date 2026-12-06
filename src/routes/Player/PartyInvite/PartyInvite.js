// Copyright (C) 2017-2026 Smart code 203358507

// "Invite": the room code, a link and a QR code to it. The link opens the
// title's page on the other person's phone, PC or TV (in their browser, from
// the party service on this network); they pick a source with their own
// addons and the player joins the room.

const React = require('react');
const PropTypes = require('prop-types');
const classnames = require('classnames');
const { useTranslation } = require('react-i18next');
const qrcode = require('stremio/vendor/qrcode');
const { inviteBase, inviteLink } = require('../watchParty');
const styles = require('./styles.less');

const BACK_KEYS = new Set(['Escape', 'Backspace', 'GoBack', 'BrowserBack']);
const BACK_CODES = new Set([10009, 461]);

// QR as one SVG path (dark modules), with the quiet zone around it.
const qrPath = (text) => {
    const qr = qrcode(0, 'M');
    qr.addData(text, 'Byte');
    qr.make();
    const size = qr.getModuleCount();
    let path = '';
    for (let row = 0; row < size; row++) {
        for (let column = 0; column < size; column++) {
            if (qr.isDark(row, column)) path += `M${column + 4},${row + 4}h1v1h-1z`;
        }
    }
    return { path, size: size + 8 };
};

const readConfigured = () => {
    try {
        return window.localStorage.getItem('party.webUrl');
    } catch {
        return null;
    }
};

const PartyInvite = ({ className, room, serviceUrl, meta, onClose }) => {
    const { t } = useTranslation();
    // Addresses of the party service the other devices can reach.
    const [info, setInfo] = React.useState(null);
    const [copied, setCopied] = React.useState(false);

    React.useEffect(() => {
        if (typeof serviceUrl !== 'string') return undefined;
        const controller = typeof AbortController === 'function' ? new AbortController() : null;
        fetch(`${serviceUrl}/party/info`, { signal: controller?.signal })
            .then((response) => (response.ok ? response.json() : null))
            .then((data) => setInfo(data && Array.isArray(data.urls) ? data : { urls: [], app: false }))
            .catch(() => setInfo({ urls: [], app: false }));
        return () => controller?.abort();
    }, [serviceUrl]);

    // The service as others see it: this device's address for it, unless it
    // is a loopback one, then the first network address it reports.
    const reachable = React.useMemo(() => {
        if (typeof serviceUrl !== 'string') return null;
        const local = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(serviceUrl);
        if (!local) return serviceUrl;
        return info?.urls[0] ?? null;
    }, [serviceUrl, info]);

    const base = React.useMemo(() => (reachable !== null ? inviteBase(window.location, readConfigured(), reachable) : null), [reachable]);
    const link = React.useMemo(() => {
        if (meta === null || base === null) return null;
        return inviteLink({ base, type: meta.type, id: meta.id, videoId: meta.videoId, room, server: reachable });
    }, [meta, base, reachable, room]);

    const qr = React.useMemo(() => (link !== null ? qrPath(link) : null), [link]);

    const copy = React.useCallback(() => {
        if (link === null) return;
        navigator.clipboard?.writeText(link).then(() => setCopied(true), () => null);
    }, [link]);

    React.useEffect(() => {
        const onKeyDown = (event) => {
            if (BACK_KEYS.has(event.key) || BACK_CODES.has(event.keyCode)) {
                event.preventDefault();
                event.stopPropagation();
                onClose();
            } else if (event.key === 'Enter') {
                event.preventDefault();
                event.stopPropagation();
                copy();
            }
        };
        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
    }, [onClose, copy]);

    const waiting = info === null && typeof serviceUrl === 'string';
    // The link opens the app from the party service, which is not serving it.
    const noApp = info !== null && !info.app && base !== null && reachable !== null && base.startsWith(reachable);

    return (
        <div className={classnames(className, styles['backdrop'])} onClick={onClose}>
            <div className={styles['card']} role={'dialog'} aria-label={t('PARTY_INVITE')} onClick={(event) => event.stopPropagation()}>
                <div className={styles['qr']}>
                    {
                        qr !== null ?
                            <svg viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering={'crispEdges'}>
                                <rect width={qr.size} height={qr.size} fill={'#ffffff'} />
                                <path d={qr.path} fill={'#000000'} />
                            </svg>
                            :
                            <div className={styles['qr-empty']}>{waiting ? t('PARTY_INVITE_LOADING') : t('PARTY_INVITE_UNAVAILABLE')}</div>
                    }
                </div>
                <div className={styles['side']}>
                    <div className={styles['title']}>{t('PARTY_INVITE')}</div>
                    <div className={styles['label']}>{t('PARTY_INVITE_CODE')}</div>
                    <div className={styles['code']}>{room}</div>
                    <div className={styles['help']}>{t('PARTY_INVITE_HELP')}</div>
                    {link !== null ? <div className={styles['link']}>{link}</div> : null}
                    {noApp ? <div className={styles['warning']}>{t('PARTY_INVITE_NO_APP')}</div> : null}
                    <div className={styles['buttons']}>
                        <button type={'button'} className={classnames(styles['button'], styles['primary'])} disabled={link === null} onClick={copy}>
                            {copied ? t('PARTY_INVITE_COPIED') : t('PARTY_INVITE_COPY')}
                        </button>
                        <button type={'button'} className={styles['button']} onClick={onClose}>{t('PARTY_INVITE_CLOSE')}</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

PartyInvite.propTypes = {
    className: PropTypes.string,
    room: PropTypes.string.isRequired,
    serviceUrl: PropTypes.string,
    meta: PropTypes.shape({ type: PropTypes.string, id: PropTypes.string, videoId: PropTypes.string }),
    onClose: PropTypes.func.isRequired,
};

module.exports = PartyInvite;
