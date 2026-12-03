// Copyright (C) 2017-2026 Smart code 203358507

// Every route renders an empty `.modals-container`; a dialog is open only when
// one of them has content. (Matching `[class*="modal"]` also hits the empty
// containers, so it is always true.)
const isModalOpen = (root = document) => {
    return Array.from(root.querySelectorAll('.modals-container')).some((container) => container.childElementCount > 0);
};

module.exports = isModalOpen;
