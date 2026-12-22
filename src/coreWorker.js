// Copyright (C) 2017-2026 Smart code 203358507

// The core's Web Worker: lets the TV apps (file://) load the core's .wasm.
require('./common/fileFetch').installFileFetch(self);
// One download of the same big catalog when the core asks twice.
require('./common/fetchDedupe').installFetchDedupe(self);
// Nothing is asked of the addons turned off (common/disabledAddons.js).
require('./common/disabledFetch').installDisabledFetch(self);
require('@stremio/stremio-core-web/worker');
