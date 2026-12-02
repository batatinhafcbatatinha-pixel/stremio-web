// Copyright (C) 2017-2026 Smart code 203358507

const React = require('react');
const { companionServiceUrl } = require('./companionService');
const { followState, isLocalChange, expectedTime } = require('./watchParty');

const HEARTBEAT_MS = 5000;
const ECHO_MS = 1500;

const socketUrl = (companionUrl, room) => `${companionUrl.replace(/^http/, 'ws')}/party/${encodeURIComponent(room)}`;

// Keeps this player in step with a watch party room.
// Returns { room, members, status } ('off' | 'connecting' | 'on' | 'error').
const useWatchParty = ({ room, name, media, streamingServerUrl, paused, time, setPaused, setTime }) => {
    // Without a streaming server, the companion on this machine.
    const companionUrl = React.useMemo(() => companionServiceUrl(streamingServerUrl ?? 'http://127.0.0.1:11470'), [streamingServerUrl]);
    const [members, setMembers] = React.useState([]);
    const [status, setStatus] = React.useState('off');
    const socketRef = React.useRef(null);
    const localRef = React.useRef({ paused, time });
    const lastSeenRef = React.useRef(null);
    const applyingUntilRef = React.useRef(0);
    const leaderRef = React.useRef(false);
    const controlsRef = React.useRef({ setPaused, setTime });
    localRef.current = { paused, time };
    controlsRef.current = { setPaused, setTime };

    const send = React.useCallback((message) => {
        const socket = socketRef.current;
        if (socket !== null && socket.readyState === 1) socket.send(JSON.stringify(message));
    }, []);

    const sendState = React.useCallback(() => {
        const { paused, time } = localRef.current;
        if (typeof paused !== 'boolean' || !Number.isFinite(time)) return;
        leaderRef.current = true;
        send({ type: 'state', paused, time: Math.round(time) });
    }, [send]);

    const follow = React.useCallback((remote) => {
        if (!remote) return;
        leaderRef.current = false;
        const actions = followState(localRef.current, remote);
        if (Object.keys(actions).length === 0) return;
        applyingUntilRef.current = Date.now() + ECHO_MS;
        if (actions.time !== undefined) controlsRef.current.setTime(actions.time);
        if (actions.paused !== undefined) controlsRef.current.setPaused(actions.paused);
        lastSeenRef.current = { paused: remote.paused, time: expectedTime(remote, Date.now()), at: Date.now() };
    }, []);

    React.useEffect(() => {
        setMembers([]);
        if (room === null || companionUrl === null) {
            setStatus('off');
            return undefined;
        }
        setStatus('connecting');
        let closed = false;
        let socket;
        try {
            socket = new WebSocket(socketUrl(companionUrl, room));
        } catch {
            setStatus('error');
            return undefined;
        }
        socketRef.current = socket;
        socket.onopen = () => {
            socket.send(JSON.stringify({ type: 'join', name, media }));
        };
        socket.onmessage = (event) => {
            let message;
            try {
                message = JSON.parse(event.data);
            } catch {
                return;
            }
            if (message.type === 'welcome') {
                setStatus('on');
                if (message.state) follow(message.state);
                else sendState();
            } else if (message.type === 'members') {
                setMembers(Array.isArray(message.members) ? message.members : []);
            } else if (message.type === 'state') {
                follow(message);
            }
        };
        socket.onerror = () => {
            if (!closed) setStatus('error');
        };
        socket.onclose = () => {
            if (!closed) setStatus('error');
        };
        return () => {
            closed = true;
            socketRef.current = null;
            leaderRef.current = false;
            socket.close();
        };
    }, [room, companionUrl, media]);

    // Local play / pause / seek goes to the room (not the echo of a remote one).
    React.useEffect(() => {
        if (status !== 'on' || typeof paused !== 'boolean' || !Number.isFinite(time)) return;
        const now = Date.now();
        const previous = lastSeenRef.current;
        lastSeenRef.current = { paused, time, at: now };
        if (now < applyingUntilRef.current) return;
        if (previous !== null && isLocalChange(previous, { paused, time }, now - previous.at)) sendState();
    }, [status, paused, time, sendState]);

    // The last one to act keeps the room's clock fresh.
    React.useEffect(() => {
        if (status !== 'on') return undefined;
        const timer = setInterval(() => {
            if (leaderRef.current && localRef.current.paused === false) sendState();
        }, HEARTBEAT_MS);
        return () => clearInterval(timer);
    }, [status, sendState]);

    return { room, members, status };
};

module.exports = useWatchParty;
