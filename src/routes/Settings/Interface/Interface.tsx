import React from 'react';
import { useTranslation } from 'react-i18next';
import { Scale, MultiselectMenu, Toggle } from 'stremio/components';
import { Group, Row } from '../components';
import useInterfaceOptions from './useInterfaceOptions';
import SpotlightSettings, { type SpotlightState } from './SpotlightSettings';
import Appearance from '../Appearance';
import ThemeLink from './ThemeLink/ThemeLink';

type Props = {
    profile: Profile,
    spotlight: SpotlightState,
};

const Interface = ({ profile, spotlight }: Props) => {
    const { t } = useTranslation();

    const {
        interfaceLanguageSelect,
        interfaceThemes,
        setInterfaceTheme,
        interfaceSize,
        hideSpoilersToggle,
        gamepadSupportToggle,
    } = useInterfaceOptions(profile);

    return (
        <React.Fragment>
            <Group title={t('SETTINGS_GROUP_LANGUAGE_DISPLAY')}>
                <Row rowId={'lang'} label={t('SETTINGS_UI_LANGUAGE')} control={'wide'}>
                    <MultiselectMenu className={'multiselect'} portal={true} {...interfaceLanguageSelect} />
                </Row>
                {/* Themes are open to every account in this fork (docs/temas.md). */}
                <Row rowId={'theme'} label={t('THEME')} control={'wide'}>
                    <MultiselectMenu className={'multiselect'} portal={true} {...interfaceThemes} />
                </Row>
                <Row rowId={'themeLink'} label={t('SETTINGS_THEME_LINK')} description={t('SETTINGS_THEME_LINK_DESCRIPTION')} control={'wide'} stackOnPhone={true}>
                    <ThemeLink onTheme={setInterfaceTheme} />
                </Row>
                <Row rowId={'zoom'} label={t('SETTINGS_UI_ZOOM')} control={'scale'} stackOnPhone={true}>
                    <Scale {...interfaceSize} />
                </Row>
            </Group>
            {
                profile.hasPremium &&
                    <Appearance profile={profile} />
            }
            <Group title={t('SETTINGS_SECTION_BOARD')}>
                <SpotlightSettings profile={profile} spotlight={spotlight} />
            </Group>
            <Group title={t('SETTINGS_GROUP_BEHAVIOR')}>
                <Row rowId={'blur'} label={t('SETTINGS_BLUR_UNWATCHED_IMAGE')}>
                    <Toggle aria-label={t('SETTINGS_BLUR_UNWATCHED_IMAGE')} {...hideSpoilersToggle} />
                </Row>
                <Row rowId={'gamepad'} label={t('SETTINGS_GAMEPAD')}>
                    <Toggle aria-label={t('SETTINGS_GAMEPAD')} {...gamepadSupportToggle} />
                </Row>
            </Group>
        </React.Fragment>
    );
};

export default Interface;
