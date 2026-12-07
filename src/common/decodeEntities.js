// Copyright (C) 2017-2026 Smart code 203358507

// Cinemeta sends some names with HTML entities ("O&apos;Dea").
const ENTITIES = { amp: '&', apos: '\'', quot: '"', lt: '<', gt: '>', nbsp: ' ' };

const decodeEntities = (value) => (typeof value !== 'string' ? value : value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code) => {
    if (code[0] === '#') {
        const point = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
        return Number.isFinite(point) && point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : match;
    }
    return ENTITIES[code.toLowerCase()] ?? match;
}));

module.exports = decodeEntities;
