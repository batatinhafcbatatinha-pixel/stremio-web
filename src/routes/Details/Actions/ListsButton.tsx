// Copyright (C) 2017-2026 Smart code 203358507

import React from 'react';
import { useTranslation } from 'react-i18next';
import classNames from 'classnames';
import Icon from '@stremio/stremio-icons/react';
import Button from 'stremio/components/Button';
import ModalDialog from 'stremio/components/ModalDialog';
import { Tooltip } from 'stremio/common/Tooltips';
import useBinaryState from 'stremio/common/useBinaryState';
import { LISTS, isInList, toggle } from 'stremio/common/customLists';
import styles from './Actions.less';

const useCustomLists = require('stremio/common/useCustomLists');

export type ListMeta = { id: string, type: string, name: string, poster?: string | null };

type Props = {
    meta: ListMeta,
};

// Favourites, watch again, abandoned (personal lists on this device).
const ListsButton = ({ meta }: Props) => {
    const { t } = useTranslation();
    const [open, openDialog, closeDialog] = useBinaryState(false);
    const lists = useCustomLists();
    const inAny = LISTS.some((list) => isInList(lists, list, meta.id));

    return (
        <React.Fragment>
            <Button className={classNames(styles['button'], styles['round'])} aria-label={t('LISTS_TITLE')} onClick={openDialog}>
                <Tooltip label={t('LISTS_TITLE')} position={'top'} />
                <Icon className={styles['icon']} name={inAny ? 'heart' : 'heart-outline'} />
                <div className={styles['label']}>{t('LISTS_TITLE')}</div>
            </Button>
            {
                open ?
                    <ModalDialog title={t('LISTS_TITLE')} onCloseRequest={closeDialog}>
                        <div className={styles['lists']}>
                            {
                                LISTS.map((list) => {
                                    const checked = isInList(lists, list, meta.id);
                                    return (
                                        <Button key={list} className={classNames(styles['list-option'], { [styles['checked']]: checked })} onClick={() => toggle(list, meta)}>
                                            <Icon className={styles['list-icon']} name={checked ? 'checkmark' : 'add'} />
                                            <div className={styles['list-label']}>{t(`LISTS_${list.toUpperCase()}`)}</div>
                                        </Button>
                                    );
                                })
                            }
                        </div>
                    </ModalDialog>
                    :
                    null
            }
        </React.Fragment>
    );
};

export default ListsButton;
