// TV apps (file://): fetch of local files goes through XHR, which still works.
const { installFileFetch, contentType } = require('../src/common/fileFetch');

class FakeXHR {
    open(method, url) { this.url = url; }
    send() {
        this.status = 0;
        this.response = new TextEncoder().encode('wasm!').buffer;
        setTimeout(() => this.onload(), 0);
    }
}

const scope = (protocol) => ({
    location: { protocol, href: `${protocol}//media/app/index.html` },
    fetch: jest.fn(() => Promise.resolve('network')),
    XMLHttpRequest: FakeXHR,
    Response,
});

describe('file fetch for TV apps', () => {
    it('reads local files with XHR, with the right type for wasm', async () => {
        const s = scope('file:');
        expect(installFileFetch(s)).toBe(true);
        const response = await s.fetch(new URL('binaries/core.wasm', 'file:///media/app/x/scripts/worker.js'));
        expect(response.status).toBe(200);
        expect(response.headers.get('Content-Type')).toBe('application/wasm');
        expect(await response.text()).toBe('wasm!');
    });

    it('leaves network requests and the web app alone', async () => {
        const s = scope('file:');
        installFileFetch(s);
        const original = s.fetch;
        expect(installFileFetch(s)).toBe(false);
        expect(s.fetch).toBe(original);
        const web = scope('https:');
        expect(installFileFetch(web)).toBe(false);
        expect(contentType('/a/b.JSON')).toBe('application/json');
    });
});
