// Copyright (C) 2017-2026 Smart code 203358507

const React = require('react');
const { load, EVENT } = require('./customLists');

// Current lists; updates when any screen changes them.
const useCustomLists = () => {
    const [lists, setLists] = React.useState(load);
    React.useEffect(() => {
        const onChange = () => setLists(load());
        window.addEventListener(EVENT, onChange);
        window.addEventListener('storage', onChange);
        return () => {
            window.removeEventListener(EVENT, onChange);
            window.removeEventListener('storage', onChange);
        };
    }, []);
    return lists;
};

module.exports = useCustomLists;
