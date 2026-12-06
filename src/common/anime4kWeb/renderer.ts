// Copyright (C) 2017-2026 Smart code 203358507

import { evalRpn, passSource, VERTEX_SOURCE, type HookPass, type Sizes } from './mpvHooks';

// Runs mpv hook shaders (Anime4K) on video frames with WebGL2, the way mpv
// does: the MAIN hooks in order, then PREKERNEL, then the picture is scaled
// into the output rectangle.

type Texture = { texture: WebGLTexture, w: number, h: number };
type Compiled = { program: WebGLProgram, uniforms: Map<string, WebGLUniformLocation | null> };

const BLIT_SOURCE = [
    '#version 300 es',
    'precision highp float;',
    'in vec2 v_pos;',
    'out vec4 fragColor;',
    'uniform sampler2D src;',
    'void main() { fragColor = vec4(clamp(texture(src, v_pos).rgb, 0.0, 1.0), 1.0); }',
].join('\n');

export class RendererError extends Error {
    constructor(public reason: 'webgl' | 'float' | 'shader' | 'cors', message: string) {
        super(message);
    }
}

export class Anime4kRenderer {
    private gl: WebGL2RenderingContext;
    private passes: HookPass[] = [];
    private programs: Compiled[] = [];
    private targets: (Texture | null)[] = [];
    private framebuffer: WebGLFramebuffer;
    private native: Texture;
    private blit: Compiled;
    private floatFormat: number;

    constructor(private canvas: HTMLCanvasElement) {
        const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
        if (!gl) throw new RendererError('webgl', 'WebGL2 is not available');
        this.gl = gl;
        // Negative values travel between the network layers: float targets.
        if (gl.getExtension('EXT_color_buffer_float')) {
            this.floatFormat = gl.RGBA16F;
        } else if (gl.getExtension('EXT_color_buffer_half_float')) {
            this.floatFormat = gl.RGBA16F;
        } else {
            throw new RendererError('float', 'float render targets are not available');
        }
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        this.framebuffer = gl.createFramebuffer() as WebGLFramebuffer;
        this.native = { texture: this.createTexture(), w: 0, h: 0 };
        this.blit = this.compile(BLIT_SOURCE, ['src']);
    }

    setPasses(passes: HookPass[]) {
        this.dispose(false);
        this.passes = passes;
        this.programs = passes.map((pass) => this.compile(passSource(pass), pass.binds));
        this.targets = passes.map(() => null);
    }

    // Draws one frame. `output` is the picture's rectangle on the canvas, in pixels.
    render(video: HTMLVideoElement, output: { x: number, y: number, w: number, h: number }) {
        const gl = this.gl;
        const width = video.videoWidth;
        const height = video.videoHeight;
        if (width === 0 || height === 0) return;
        gl.bindTexture(gl.TEXTURE_2D, this.native.texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        try {
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, video);
        } catch (error) {
            if ((error as Error).name === 'SecurityError') throw new RendererError('cors', 'the video was not loaded with CORS');
            throw error;
        }
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        this.native.w = width;
        this.native.h = height;

        const named = new Map<string, Texture>([['NATIVE', this.native], ['MAIN', this.native]]);
        const sizes = (): Sizes => {
            const result: Sizes = { OUTPUT: { w: output.w, h: output.h } };
            named.forEach((texture, name) => {
                result[name] = { w: texture.w, h: texture.h };
            });
            return result;
        };

        ['MAIN', 'PREKERNEL'].forEach((stage) => {
            this.passes.forEach((pass, index) => {
                if (pass.hook !== stage) return;
                const hooked = named.get('MAIN') as Texture;
                const all = { ...sizes(), HOOKED: { w: hooked.w, h: hooked.h } };
                if (pass.when !== null && !evalRpn(pass.when, all)) return;
                const w = Math.max(1, Math.round(pass.width !== null ? evalRpn(pass.width, all) : hooked.w));
                const h = Math.max(1, Math.round(pass.height !== null ? evalRpn(pass.height, all) : hooked.h));
                const target = this.target(index, w, h);
                gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);
                gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0);
                gl.viewport(0, 0, w, h);
                const compiled = this.programs[index];
                gl.useProgram(compiled.program);
                pass.binds.forEach((name, unit) => {
                    const texture = name === 'HOOKED' ? hooked : named.get(name);
                    if (!texture) return;
                    gl.activeTexture(gl.TEXTURE0 + unit);
                    gl.bindTexture(gl.TEXTURE_2D, texture.texture);
                    gl.uniform1i(compiled.uniforms.get(`${name}_raw`) ?? null, unit);
                    gl.uniform2f(compiled.uniforms.get(`${name}_size`) ?? null, texture.w, texture.h);
                    gl.uniform2f(compiled.uniforms.get(`${name}_pt`) ?? null, 1 / texture.w, 1 / texture.h);
                });
                this.draw(compiled.program);
                named.set(pass.save ?? 'MAIN', target);
            });
        });

        // Into the canvas, fitted like the video element would be.
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.viewport(output.x, this.canvas.height - output.y - output.h, output.w, output.h);
        gl.useProgram(this.blit.program);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, (named.get('MAIN') as Texture).texture);
        gl.uniform1i(this.blit.uniforms.get('src_raw') ?? null, 0);
        this.draw(this.blit.program);
    }

    dispose(all = true) {
        const gl = this.gl;
        this.programs.forEach(({ program }) => gl.deleteProgram(program));
        this.targets.forEach((target) => target && gl.deleteTexture(target.texture));
        this.programs = [];
        this.targets = [];
        if (all) {
            gl.deleteTexture(this.native.texture);
            gl.deleteFramebuffer(this.framebuffer);
            gl.deleteProgram(this.blit.program);
            gl.getExtension('WEBGL_lose_context')?.loseContext();
        }
    }

    private draw(program: WebGLProgram) {
        const gl = this.gl;
        const location = gl.getAttribLocation(program, 'a_pos');
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, 2, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    private target(index: number, w: number, h: number): Texture {
        const gl = this.gl;
        const current = this.targets[index];
        if (current && current.w === w && current.h === h) return current;
        if (current) gl.deleteTexture(current.texture);
        const texture = this.createTexture();
        gl.texImage2D(gl.TEXTURE_2D, 0, this.floatFormat, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
        const created = { texture, w, h };
        this.targets[index] = created;
        return created;
    }

    private createTexture() {
        const gl = this.gl;
        const texture = gl.createTexture() as WebGLTexture;
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return texture;
    }

    private compile(fragment: string, binds: string[]): Compiled {
        const gl = this.gl;
        const shader = (type: number, source: string) => {
            const created = gl.createShader(type) as WebGLShader;
            gl.shaderSource(created, source);
            gl.compileShader(created);
            if (!gl.getShaderParameter(created, gl.COMPILE_STATUS)) {
                const log = gl.getShaderInfoLog(created);
                gl.deleteShader(created);
                throw new RendererError('shader', `shader: ${log}`);
            }
            return created;
        };
        const program = gl.createProgram() as WebGLProgram;
        const vertex = shader(gl.VERTEX_SHADER, VERTEX_SOURCE);
        const frag = shader(gl.FRAGMENT_SHADER, fragment);
        gl.attachShader(program, vertex);
        gl.attachShader(program, frag);
        gl.linkProgram(program);
        gl.deleteShader(vertex);
        gl.deleteShader(frag);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new RendererError('shader', `link: ${gl.getProgramInfoLog(program)}`);
        const uniforms = new Map<string, WebGLUniformLocation | null>();
        const names = binds.length > 0 ? binds : [];
        names.forEach((name) => ['raw', 'size', 'pt'].forEach((suffix) => uniforms.set(`${name}_${suffix}`, gl.getUniformLocation(program, `${name}_${suffix}`))));
        if (binds.length === 0 || fragment === BLIT_SOURCE) uniforms.set('src_raw', gl.getUniformLocation(program, 'src'));
        return { program, uniforms };
    }
}
