// Copyright (C) 2017-2026 Smart code 203358507

const React = require('react');
const { createDeadSourceCheck } = require('./deadSource');

// Whether the torrent of `sourceKey` sends next to nothing while the film has
// not started (`starting`). `onDead` is called once.
const useDeadSource = ({ sourceKey, starting, stats, onDead }) => {
    const [dead, setDead] = React.useState(false);
    const latest = React.useRef({ stats, onDead });
    latest.current = { stats, onDead };
    React.useEffect(() => {
        setDead(false);
        if (sourceKey === null || !starting) return undefined;
        const isDead = createDeadSourceCheck();
        const timer = setInterval(() => {
            if (!isDead(latest.current.stats)) return;
            clearInterval(timer);
            setDead(true);
            latest.current.onDead();
        }, 1000);
        return () => clearInterval(timer);
    }, [sourceKey, starting]);
    return dead;
};

module.exports = useDeadSource;
