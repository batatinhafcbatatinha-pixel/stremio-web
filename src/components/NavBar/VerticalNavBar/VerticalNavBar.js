// Copyright (C) 2017-2023 Smart code 203358507

const React = require('react');
const PropTypes = require('prop-types');
const classnames = require('classnames');
const { useTranslation } = require('react-i18next');
const { default: Avatar } = require('stremio/components/Avatar');
const { Button } = require('stremio/components');
const NavMenu = require('stremio/components/NavBar/HorizontalNavBar/NavMenu');
const NavTabButton = require('./NavTabButton');
const styles = require('./styles');

const VerticalNavBar = React.memo(React.forwardRef(({ className, selected, tabs, profileMenu }, ref) => {
    const { t } = useTranslation();
    const renderProfileLabel = React.useCallback(({ ref, className, onClick, children, avatar }) => (
        <Button ref={ref} className={classnames(className, styles['profile-button'])} title={t('ACCOUNT')} onClick={onClick}>
            <Avatar src={avatar} className={styles['avatar']} small />
            {children}
        </Button>
    ), [t]);
    return (
        <nav ref={ref} className={classnames(className, styles['vertical-nav-bar-container'], { [styles['with-profile']]: profileMenu })}>
            {
                Array.isArray(tabs) ?
                    tabs.map((tab, index) => (
                        <NavTabButton
                            key={index}
                            className={styles['nav-tab-button']}
                            selected={tab.id === selected}
                            href={tab.href}
                            logo={tab.logo}
                            icon={tab.icon}
                            label={t(tab.label)}
                            onClick={tab.onClick}
                        />
                    ))
                    :
                    null
            }
            {
                profileMenu ?
                    <NavMenu className={styles['profile-menu']} menuClassName={styles['profile-menu-popup']} direction={'top-right'} renderLabel={renderProfileLabel} />
                    :
                    null
            }
        </nav>
    );
}));

VerticalNavBar.displayName = 'VerticalNavBar';

VerticalNavBar.propTypes = {
    className: PropTypes.string,
    selected: PropTypes.string,
    tabs: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string,
        label: PropTypes.string,
        logo: PropTypes.string,
        icon: PropTypes.string,
        href: PropTypes.string,
        onClick: PropTypes.func
    })),
    profileMenu: PropTypes.bool
};

module.exports = VerticalNavBar;
