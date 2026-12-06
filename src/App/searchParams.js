// Copyright (C) 2017-2026 Smart code 203358507

// Query of the route (`#/path?x=1`) and of the page (`index.html?x=1`) together.
const readSearchParams = (routePath, pageSearch) => {
    const params = new URLSearchParams();
    [routePath.includes('?') ? routePath.slice(routePath.indexOf('?') + 1) : '', (pageSearch || '').replace(/^\?/, '')].forEach((query) => {
        new URLSearchParams(query).forEach((value, key) => params.append(key, value));
    });
    return { searchParams: params };
};

module.exports = { readSearchParams };
