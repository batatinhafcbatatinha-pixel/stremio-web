const { readSearchParams } = require('../src/App/searchParams');

describe('search params of the page and of the route', () => {
    it('reads a streaming server from a TV app page (file: origin)', () => {
        const { searchParams } = readSearchParams('/', '?streamingServerUrl=http%3A%2F%2F192.168.0.10%3A11470');
        expect(searchParams.getAll('streamingServerUrl').pop()).toBe('http://192.168.0.10:11470');
    });

    it('reads it from the route too, the route last', () => {
        const { searchParams } = readSearchParams('/board?streamingServerUrl=http://b:11470', '?streamingServerUrl=http://a:11470');
        expect(searchParams.getAll('streamingServerUrl')).toEqual(['http://b:11470', 'http://a:11470']);
    });
});
