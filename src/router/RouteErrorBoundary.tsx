// Copyright (C) 2017-2026 Smart code 203358507

import React from 'react';
import { useTranslation } from 'react-i18next';
import styles from './RouteErrorBoundary.less';

// One screen failing to render shows this in its place; before, the whole app
// went blank (React unmounts everything above an uncaught error).

const Fallback = ({ onRetry }: { onRetry: () => void }) => {
    const { t } = useTranslation();
    return (
        <div className={styles['route-error']} role={'alert'}>
            <div className={styles['title']}>{t('ROUTE_ERROR_TITLE')}</div>
            <div className={styles['description']}>{t('ROUTE_ERROR_DESC')}</div>
            <div className={styles['buttons']}>
                <button className={styles['button']} onClick={() => window.history.back()}>{t('ROUTE_ERROR_BACK')}</button>
                <button className={styles['button']} onClick={onRetry}>{t('ROUTE_ERROR_RETRY')}</button>
            </div>
        </div>
    );
};

// resetKey: the screen's address; going somewhere else clears the error.
type Props = { children: React.ReactNode, resetKey: string };
type State = { failed: boolean };

class RouteErrorBoundary extends React.Component<Props, State> {
    state: State = { failed: false };

    static getDerivedStateFromError(): State {
        return { failed: true };
    }

    componentDidCatch(error: unknown, info: React.ErrorInfo) {
        console.error('Screen failed to render', error, info?.componentStack);
    }

    componentDidUpdate(previous: Props) {
        if (this.state.failed && previous.resetKey !== this.props.resetKey) {
            this.setState({ failed: false });
        }
    }

    retry = () => this.setState({ failed: false });

    render() {
        return this.state.failed ? <Fallback onRetry={this.retry} /> : this.props.children;
    }
}

export default RouteErrorBoundary;
