// Copyright (C) 2017-2026 Smart code 203358507

import React from 'react';
import classnames from 'classnames';
import { Button } from 'stremio/components';
import { extensionHost, useExtensionButtons } from 'stremio/common/extensions';
import styles from './ExtensionButtons.less';

// Buttons that Stremio Extensions put in the player (permission "ui.buttons").
const ExtensionButtons = ({ className }: { className?: string }) => {
    const buttons = useExtensionButtons();
    if (buttons.length === 0) return null;
    return (
        <div className={classnames(className, styles['extension-buttons'])}>
            {buttons.map((button) => (
                <Button
                    key={button.key}
                    className={styles['button']}
                    title={button.extensionName}
                    onClick={() => extensionHost.clickButton(button.key)}
                >
                    {button.label}
                </Button>
            ))}
        </div>
    );
};

export default ExtensionButtons;
