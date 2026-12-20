import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import themes, { getActiveSeasonalTheme, listThemes } from 'stremio/themes';
import useNow from 'stremio/common/useNow';
import { useCore } from 'stremio/core';
import { interfaceLanguages, useLanguageSorting } from 'stremio/common';
import { INTERFACE_SCALES, TV_INTERFACE_SCALES } from 'stremio/common/CONSTANTS';
import { isTV } from 'stremio/common/Platform/device';
import { normalizeInterfaceScale } from 'stremio/common/interfaceScale';

const AUTOMATIC_THEME = 'default';

const useInterfaceOptions = (profile: Profile) => {
    const core = useCore();
    const { t } = useTranslation();

    const interfaceLanguageOptions = useMemo(() =>
        interfaceLanguages.map(({ name, codes }) => ({
            value: codes[0],
            label: name,
        })),
    []);

    const { sortedOptions } = useLanguageSorting(interfaceLanguageOptions);

    const interfaceLanguageSelect = useMemo(() => ({
        options: sortedOptions,
        value:
            interfaceLanguages.find(({ codes }) => codes[1] === profile.settings.interfaceLanguage)?.codes?.[0] ||
            profile.settings.interfaceLanguage,
        onSelect: (value: string) => {
            core.transport.dispatch({
                action: 'Ctx',
                args: {
                    action: 'UpdateSettings',
                    args: {
                        ...profile.settings,
                        interfaceLanguage: value
                    }
                }
            });
        }
    }), [profile.settings, sortedOptions]);

    const setInterfaceTheme = useCallback((value: string) => {
        core.transport.dispatch({
            action: 'Ctx',
            args: {
                action: 'UpdateSettings',
                args: {
                    ...profile.settings,
                    interfaceTheme: value
                }
            }
        });
    }, [profile.settings, core.transport]);

    // Every theme is open to every account in this fork (docs/temas.md); a
    // seasonal theme is the automatic choice while it is in season.
    const now = useNow(true, 60000);
    const interfaceThemes = useMemo(() => {
        const date = new Date(now);
        const activeSeasonal = getActiveSeasonalTheme(date);
        const { interfaceTheme } = profile.settings;
        const options = listThemes(interfaceTheme ?? themes.default, date)
            .map(({ manifest, seasonal }) => ({
                label: manifest.name,
                value: manifest.id,
                badgeIcon: seasonal ? 'calendar' : undefined,
            }));

        if (activeSeasonal) {
            options.unshift({
                label: `${t('THEME_DEFAULT')} (${activeSeasonal.manifest.name})`,
                value: AUTOMATIC_THEME,
                badgeIcon: 'calendar',
            });
        }

        const onSelect = (value: string) => {
            core.transport.dispatch({
                action: 'Ctx',
                args: {
                    action: 'UpdateSettings',
                    args: {
                        ...profile.settings,
                        interfaceTheme: value === AUTOMATIC_THEME ? null : value
                    }
                }
            });
        };

        return {
            options,
            value: interfaceTheme ?? (activeSeasonal ? AUTOMATIC_THEME : themes.default),
            onSelect,
        };
    }, [profile.settings, now, core.transport, t]);

    const interfaceSize = useMemo(() => ({
        value: isTV ? Math.min(normalizeInterfaceScale(profile.settings.interfaceScale), 125) : normalizeInterfaceScale(profile.settings.interfaceScale),
        options: isTV ? TV_INTERFACE_SCALES : INTERFACE_SCALES,
        onChange: (value: number) => {
            core.transport.dispatch({
                action: 'Ctx',
                args: {
                    action: 'UpdateSettings',
                    args: {
                        ...profile.settings,
                        interfaceScale: normalizeInterfaceScale(value)
                    }
                }
            });
        }
    }), [profile.settings, core.transport]);

    const hideSpoilersToggle = useMemo(() => ({
        checked: profile.settings.hideSpoilers,
        onClick: () => {
            core.transport.dispatch({
                action: 'Ctx',
                args: {
                    action: 'UpdateSettings',
                    args: {
                        ...profile.settings,
                        hideSpoilers: !profile.settings.hideSpoilers
                    }
                }
            });
        }
    }), [profile.settings]);

    const gamepadSupportToggle = useMemo(() => ({
        checked: profile.settings.gamepadSupport,
        onClick: () => {
            core.transport.dispatch({
                action: 'Ctx',
                args: {
                    action: 'UpdateSettings',
                    args: {
                        ...profile.settings,
                        gamepadSupport: !profile.settings.gamepadSupport
                    }
                }
            });
        }
    }), [profile.settings]);

    return {
        interfaceLanguageSelect,
        interfaceThemes,
        setInterfaceTheme,
        interfaceSize,
        hideSpoilersToggle,
        gamepadSupportToggle,
    };
};

export default useInterfaceOptions;
