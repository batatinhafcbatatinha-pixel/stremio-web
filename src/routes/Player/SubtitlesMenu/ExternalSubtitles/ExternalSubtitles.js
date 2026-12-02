// Copyright (C) 2017-2026 Smart code 203358507

const React = require('react');
const PropTypes = require('prop-types');
const { useTranslation } = require('react-i18next');
const Button = require('stremio/components/Button').default;
const styles = require('./styles');

const ACCEPT = '.srt,.vtt,.ass,.ssa,.sub,.txt';

// Load a subtitle from a file (desktop/web) or from a URL (any device,
// including the TV's on-screen keyboard).
const ExternalSubtitles = ({ onLoadFile, onLoadUrl }) => {
    const { t } = useTranslation();
    const inputRef = React.useRef(null);
    const [url, setUrl] = React.useState('');
    const [urlOpen, setUrlOpen] = React.useState(false);
    const validUrl = /^https?:\/\/\S+$/i.test(url.trim());

    const onFileChange = React.useCallback((event) => {
        const file = event.target.files && event.target.files[0];
        if (!file) return;
        file.arrayBuffer().then((buffer) => onLoadFile(file.name, buffer));
        event.target.value = '';
    }, [onLoadFile]);

    const submitUrl = React.useCallback((event) => {
        if (event) event.preventDefault();
        if (!validUrl) return;
        onLoadUrl(url.trim());
        setUrl('');
        setUrlOpen(false);
    }, [url, validUrl, onLoadUrl]);

    return (
        <div className={styles['external-subtitles']}>
            <div className={styles['buttons']}>
                <Button className={styles['button']} onClick={() => inputRef.current && inputRef.current.click()}>
                    {t('SUBTITLES_LOAD_FILE')}
                </Button>
                <Button className={styles['button']} onClick={() => setUrlOpen(!urlOpen)}>
                    {t('SUBTITLES_LOAD_URL')}
                </Button>
            </div>
            <input ref={inputRef} className={styles['file-input']} type={'file'} accept={ACCEPT} onChange={onFileChange} />
            {
                urlOpen ?
                    <form className={styles['url-form']} onSubmit={submitUrl}>
                        <input
                            className={styles['url-input']}
                            type={'url'}
                            value={url}
                            placeholder={'https://…/legenda.srt'}
                            autoFocus={true}
                            onChange={(event) => setUrl(event.target.value)}
                            onKeyDown={(event) => event.stopPropagation()}
                        />
                        <Button className={styles['button']} disabled={!validUrl} onClick={submitUrl}>
                            {t('SUBTITLES_LOAD_URL_ADD')}
                        </Button>
                    </form>
                    :
                    null
            }
        </div>
    );
};

ExternalSubtitles.propTypes = {
    onLoadFile: PropTypes.func.isRequired,
    onLoadUrl: PropTypes.func.isRequired,
};

module.exports = ExternalSubtitles;
