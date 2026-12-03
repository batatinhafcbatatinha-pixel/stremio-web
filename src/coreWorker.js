// Copyright (C) 2017-2026 Smart code 203358507

// The core's Web Worker: lets the TV apps (file://) load the core's .wasm.
require('./common/fileFetch').installFileFetch(self);
require('@stremio/stremio-core-web/worker.js');
