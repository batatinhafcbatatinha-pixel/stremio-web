// Copyright (C) 2017-2026 Smart code 203358507

// Player icons missing from @stremio/stremio-icons, drawn in its style
// (512 box, currentColor), so they size and color like the others.

const React = require('react');
const PropTypes = require('prop-types');

const PATHS = {
    // A screen with a small one in its corner.
    'picture-in-picture': 'M96 96h320a48 48 0 0 1 48 48v96h-40v-96a8 8 0 0 0-8-8H96a8 8 0 0 0-8 8v224a8 8 0 0 0 8 8h120v40H96a48 48 0 0 1-48-48V144a48 48 0 0 1 48-48zm168 176h176a24 24 0 0 1 24 24v104a24 24 0 0 1-24 24H264a24 24 0 0 1-24-24V296a24 24 0 0 1 24-24z',
    // A screen with an arrow down to its corner.
    'mini-player': 'M96 96h320a48 48 0 0 1 48 48v96h-40v-96a8 8 0 0 0-8-8H96a8 8 0 0 0-8 8v224a8 8 0 0 0 8 8h120v40H96a48 48 0 0 1-48-48V144a48 48 0 0 1 48-48zm168 176h176a24 24 0 0 1 24 24v104a24 24 0 0 1-24 24H264a24 24 0 0 1-24-24V296a24 24 0 0 1 24-24zM135 167l28-28 59 59v-38h40v106H156v-40h38z',
    // Out of the small window, back to the big one.
    'picture-in-picture-exit': 'M96 96h320a48 48 0 0 1 48 48v224a48 48 0 0 1-48 48H96a48 48 0 0 1-48-48V144a48 48 0 0 1 48-48zm0 40a8 8 0 0 0-8 8v224a8 8 0 0 0 8 8h320a8 8 0 0 0 8-8V144a8 8 0 0 0-8-8zm188 48h108v108h-40v-40l-59 59-28-28 59-59h-40z',
};

const PlayerIcon = ({ className, name }) => (
    <svg className={className} viewBox={'0 0 512 512'} fill={'currentColor'} aria-hidden={'true'}>
        <path d={PATHS[name]} />
    </svg>
);

PlayerIcon.propTypes = {
    className: PropTypes.string,
    name: PropTypes.oneOf(Object.keys(PATHS)).isRequired,
};

module.exports = PlayerIcon;
