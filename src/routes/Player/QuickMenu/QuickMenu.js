// Copyright (C) 2017-2026 Smart code 203358507

const React = require('react');
const PropTypes = require('prop-types');
const classnames = require('classnames');
const { useTranslation } = require('react-i18next');
const { getKeyboardShortcutKey } = require('stremio/common/Shortcuts/keyboard');
const { usePlatform } = require('stremio/common');
const { buildRows, changeRow, activateRow } = require('./quickMenuModel');
const styles = require('./styles');

// Rows that only open or run something: no ‹ › to change them.
const NO_ARROWS = ['statistics', 'nextSource', 'partyEmotes', 'partyAvatar', 'partyInvite'];

// Remote-first menu over the video: ↑/↓ pick a row, ←/→ change it,
// OK opens the full menu for that row, Back closes (handled by the player).
const QuickMenu = React.forwardRef(({ className, state, onAction, onClose }, ref) => {
    const { t } = useTranslation();
    const platform = usePlatform();
    const rows = React.useMemo(() => buildRows(state), [state]);
    const [focused, setFocused] = React.useState(0);
    const focusedIndex = Math.min(focused, Math.max(0, rows.length - 1));

    const run = React.useCallback((action) => {
        if (action !== null) {
            onAction(action);
        }
    }, [onAction]);

    React.useEffect(() => {
        const onKeyDown = (event) => {
            const key = getKeyboardShortcutKey(event);
            const row = rows[focusedIndex];
            switch (key) {
                case 'ArrowUp':
                    setFocused(Math.max(0, focusedIndex - 1));
                    break;
                case 'ArrowDown':
                    setFocused(Math.min(rows.length - 1, focusedIndex + 1));
                    break;
                case 'ArrowLeft':
                case 'ArrowRight':
                    if (row) run(changeRow(row, key === 'ArrowRight' ? 1 : -1, state, event.repeat || event.shiftKey));
                    break;
                case 'Enter':
                case 'NumpadEnter':
                    if (row) run(activateRow(row));
                    break;
                default:
                    return;
            }
            event.preventDefault();
            event.stopPropagation();
        };
        // Capture: the menu owns the arrows while open.
        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
    }, [rows, focusedIndex, state, run]);

    const onRowClick = React.useCallback((event) => {
        const index = Number(event.currentTarget.dataset.index);
        setFocused(index);
        run(activateRow(rows[index]));
    }, [rows, run]);

    const onArrowClick = React.useCallback((event) => {
        event.stopPropagation();
        const index = Number(event.currentTarget.dataset.index);
        setFocused(index);
        run(changeRow(rows[index], Number(event.currentTarget.dataset.direction), state));
    }, [rows, state, run]);

    return (
        <div ref={ref} className={classnames(className, styles['quick-menu'])} onMouseDown={(event) => { event.nativeEvent.quickMenuClosePrevented = true; }}>
            <div className={styles['title']}>
                {t('QUICK_MENU_TITLE')}
                <span className={styles['close']} onClick={onClose}>✕</span>
            </div>
            {
                rows.map((row, index) => (
                    <div
                        key={row.id}
                        className={classnames(styles['row'], { [styles['focused']]: index === focusedIndex })}
                        data-index={index}
                        onClick={onRowClick}
                    >
                        <div className={styles['label']}>{t(row.label)}</div>
                        <div className={styles['value-container']}>
                            {!NO_ARROWS.includes(row.id) ? <span className={styles['arrow']} data-index={index} data-direction={-1} onClick={onArrowClick}>‹</span> : null}
                            <span className={styles['value']}>{row.translateValue ? t(row.value) : row.value}</span>
                            {!NO_ARROWS.includes(row.id) ? <span className={styles['arrow']} data-index={index} data-direction={1} onClick={onArrowClick}>›</span> : <span className={styles['arrow']}>›</span>}
                        </div>
                    </div>
                ))
            }
            <div className={styles['hint']}>{t(platform.isMobile ? 'QUICK_MENU_HINT_TOUCH' : 'QUICK_MENU_HINT')}</div>
        </div>
    );
});

QuickMenu.displayName = 'QuickMenu';

QuickMenu.propTypes = {
    className: PropTypes.string,
    state: PropTypes.object.isRequired,
    onAction: PropTypes.func.isRequired,
    onClose: PropTypes.func.isRequired,
};

module.exports = QuickMenu;
