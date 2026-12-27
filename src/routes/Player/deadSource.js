// Copyright (C) 2017-2026 Smart code 203358507

// A torrent whose peers send next to nothing: the player waits for minutes and
// then says the video is not supported. A film that starts does so in 10-25 s;
// one seeder of a 25 GB film trickled 0.4 MB in 45 s (measured on the TV app).
const DEAD_MS = 45000;
const ENOUGH = 3 * 1024 * 1024;

// Given the server's stats while the film has not started; true while less
// than ENOUGH has come after DEAD_MS (null: nobody even told which files it has).
const createDeadSourceCheck = (now = Date.now) => {
    const startedAt = now();
    let last = startedAt;
    let received = 0;
    return (stats) => {
        const at = now();
        // `downloaded` counts whole pieces only, and theirs are large.
        if (stats) received = Math.max(received + (stats.downloadSpeed || 0) * (at - last) / 1000, stats.downloaded || 0);
        last = at;
        return received < ENOUGH && at - startedAt >= DEAD_MS;
    };
};

module.exports = { createDeadSourceCheck, DEAD_MS };
