// Copyright (C) 2017-2026 Smart code 203358507

// index.html for the TV packages (Samsung, LG): without the scripts only the
// web needs. The Chromecast sender is loaded in the blocking way (and "//"
// becomes file:// on a TV), and Sign in with Apple cannot open on a TV; both
// only slowed the first screen down.
const WEB_ONLY = [
    /\s*<script[^>]*cast_sender\.js[^>]*><\/script>/i,
    /\s*<script[^>]*appleid\.auth\.js[^>]*><\/script>/i,
];

const stripWebOnly = (html) => WEB_ONLY.reduce((result, pattern) => result.replace(pattern, ''), html);

module.exports = { stripWebOnly };
