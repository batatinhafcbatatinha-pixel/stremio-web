import Bridge from '@stremio/stremio-core-web/bridge';
import { disabledAddons, onDisabledAddons, withoutDisabled } from 'stremio/common/disabledAddons';
import { addonAnswered } from 'stremio/common/failingAddons';

const worker = new Worker(`${process.env.COMMIT_HASH}/scripts/worker.js`);
const bridge = new Bridge(window, worker);

// Before the core asks the addons for anything.
worker.postMessage({ disabledAddons: disabledAddons() });
worker.addEventListener('message', ({ data }) => data?.addonAnswer && addonAnswered(data.addonAnswer));
onDisabledAddons((list: string[]) => worker.postMessage({ disabledAddons: list }));

const createTransport = (): CoreTransport => {
    const init = (args: object): Promise<void> => {
        return bridge.call(['init'], [args]);
    };

    const pendingStates = new Map<string, Promise<object>>();

    const askState = (model: string): Promise<object> => {
        const pending = pendingStates.get(model);
        if (pending) {
            return pending.catch(() => bridge.call(['getState'], [model]));
        }

        const request: Promise<object> = bridge.call(['getState'], [model]);
        pendingStates.set(model, request);
        const settle = () => {
            if (pendingStates.get(model) === request) {
                pendingStates.delete(model);
            }
        };
        request.then(settle, settle);
        return request;
    };

    const getState = (model: string): Promise<object> => (
        askState(model).then((state) => withoutDisabled(model, state))
    );

    const dispatch = (action: DispatchAction, model?: string): Promise<void> => {
        pendingStates.clear();
        return bridge.call(['dispatch'], [action, model, location.hash]);
    };

    const encodeStream = (stream: Stream): Promise<string> => {
        return bridge.call(['encodeStream'], [stream]);
    };

    const decodeStream = (stream: string): Promise<Stream> => {
        return bridge.call(['decodeStream'], [stream]);
    };

    const analytics = (event: object): Promise<void> => {
        return bridge.call(['analytics'], [event, location.hash]);
    };

    return {
        init,
        getState,
        dispatch,
        encodeStream,
        decodeStream,
        analytics,
    };
};

export default createTransport;
