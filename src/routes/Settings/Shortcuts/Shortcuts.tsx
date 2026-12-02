import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useShortcuts } from 'stremio/common';
import { getKeyboardShortcutKeys } from 'stremio/common/Shortcuts/keyboard';
import { LOCKED_SHORTCUTS, comboFromEvent, findConflict } from 'stremio/common/Shortcuts/customShortcuts';
import Combos from 'stremio/components/ShortcutsGroup/Combos';
import Keys from 'stremio/components/ShortcutsGroup/Combos/Keys';
import { Group, Row } from '../components';
import styles from './Shortcuts.less';

type Recording = { name: string, index: number } | null;

// Click a key combination, press the new keys (Esc cancels). Bindings are
// stored on this device; "Default" restores a shortcut.
const Shortcuts = () => {
    const { t } = useTranslation();
    const { grouped, custom, setCombo, resetCombos } = useShortcuts();
    const [recording, setRecording] = useState<Recording>(null);
    const [message, setMessage] = useState<string | null>(null);

    useEffect(() => {
        if (recording === null) return undefined;
        const onKeyDown = (event: KeyboardEvent) => {
            event.preventDefault();
            event.stopImmediatePropagation();
            if (event.key === 'Escape' && !event.ctrlKey && !event.shiftKey) {
                setRecording(null);
                return;
            }
            const keys = comboFromEvent(event, getKeyboardShortcutKeys(event));
            if (keys === null) return;
            const conflict = findConflict(grouped, keys, recording.name, recording.index);
            if (conflict !== null) {
                setMessage(t('SETTINGS_SHORTCUT_CONFLICT', { name: t(conflict.label) }));
                return;
            }
            setCombo(recording.name, recording.index, keys);
            setMessage(null);
            setRecording(null);
        };
        // Capture on window: the global shortcut listener must not see these keys.
        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
    }, [recording, grouped, setCombo, t]);

    const onReset = useCallback((name: string, count: number) => {
        for (let index = 0; index < count; index++) setCombo(name, index, null);
    }, [setCombo]);

    return (
        <React.Fragment>
            <Group title={t('SETTINGS_SHORTCUT_CUSTOMIZE')}>
                <Row label={t('SETTINGS_SHORTCUT_CUSTOMIZE_HINT')} variant={'thin'}>
                    {
                        Object.keys(custom).length > 0 &&
                            <button className={styles['link']} onClick={resetCombos}>{t('SETTINGS_SHORTCUT_RESET_ALL')}</button>
                    }
                </Row>
                {
                    message !== null &&
                        <div className={styles['message']}>{message}</div>
                }
            </Group>
            {
                grouped.map(({ name, label, shortcuts }) => (
                    <Group key={name} title={t(label)}>
                        {
                            shortcuts.map((shortcut) => (
                                <Row key={shortcut.name} rowId={shortcut.name} label={t(shortcut.label)} variant={'keys'}>
                                    {
                                        LOCKED_SHORTCUTS.has(shortcut.name) ?
                                            <Combos combos={shortcut.combos} />
                                            :
                                            <div className={styles['combos']}>
                                                {
                                                    shortcut.combos.map((keys, index) => {
                                                        const active = recording !== null && recording.name === shortcut.name && recording.index === index;
                                                        return (
                                                            <button
                                                                key={index}
                                                                className={styles['combo']}
                                                                title={t('SETTINGS_SHORTCUT_CHANGE')}
                                                                onClick={() => {
                                                                    setMessage(null);
                                                                    setRecording(active ? null : { name: shortcut.name, index });
                                                                }}
                                                            >
                                                                {active ? <span className={styles['recording']}>{t('SETTINGS_SHORTCUT_PRESS_KEYS')}</span> : <Keys keys={keys} />}
                                                            </button>
                                                        );
                                                    })
                                                }
                                                {
                                                    custom[shortcut.name] &&
                                                        <button className={styles['link']} onClick={() => onReset(shortcut.name, shortcut.combos.length)}>
                                                            {t('SETTINGS_SHORTCUT_DEFAULT')}
                                                        </button>
                                                }
                                            </div>
                                    }
                                </Row>
                            ))
                        }
                    </Group>
                ))
            }
        </React.Fragment>
    );
};

export default Shortcuts;
