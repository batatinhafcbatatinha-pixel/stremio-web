// Copyright (C) 2017-2023 Smart code 203358507

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');
const webpack = require('webpack');
const threadLoader = require('thread-loader');
const HtmlWebPackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const WorkboxPlugin = require('workbox-webpack-plugin');
const CopyWebpackPlugin = require('copy-webpack-plugin');
const TerserPlugin = require('terser-webpack-plugin');
const packageJson = require('./package.json');

const COMMIT_HASH = execSync('git rev-parse HEAD').toString().trim();
const THEME_ASSETS = path.join(path.dirname(require.resolve('@stremio/themes')), 'assets');

const THREAD_LOADER = {
    loader: 'thread-loader',
    options: {
        name: 'shared-pool',
        workers: os.cpus().length,
    },
};

threadLoader.warmup(
    THREAD_LOADER.options,
    [
        'babel-loader',
        'ts-loader',
        'css-loader',
        'postcss-loader',
        'less-loader',
    ],
);

module.exports = (env, argv) => ({
    mode: argv.mode,
    devtool: argv.mode === 'production' ? 'source-map' : 'eval-source-map',
    entry: {
        main: './src/index.js',
        worker: './src/coreWorker.js'
    },
    output: {
        path: path.join(__dirname, 'build'),
        filename: `${COMMIT_HASH}/scripts/[name].js`,
        clean: true,
    },
    module: {
        rules: [
            {
                test: /\.js$/,
                // core-legacy: an already transpiled copy of stremio-core-web (TV builds).
                exclude: /node_modules|core-legacy/,
                use: [
                    THREAD_LOADER,
                    {
                        loader: 'babel-loader',
                        options: {
                            presets: [
                                '@babel/preset-env',
                                '@babel/preset-react'
                            ],
                        }
                    }
                ]
            },
            {
                // Anime4K's mpv shaders, as text (see src/common/anime4kWeb).
                test: /\.glsl$/,
                type: 'asset/source'
            },
            {
                test: /\.(ts|tsx)$/,
                exclude: /node_modules/,
                use: [
                    THREAD_LOADER,
                    {
                        loader: 'ts-loader',
                        options: {
                            happyPackMode: true,
                            // tsconfig's nodenext makes TypeScript emit require(); ES modules
                            // let webpack drop unused exports and hoist modules together.
                            compilerOptions: {
                                module: 'esnext',
                                moduleResolution: 'bundler',
                            },
                        }
                    }
                ]
            },
            {
                test: /\.less$/,
                exclude: /node_modules/,
                use: [
                    {
                        loader: MiniCssExtractPlugin.loader,
                        options: {
                            esModule: false
                        }
                    },
                    THREAD_LOADER,
                    {
                        loader: 'css-loader',
                        options: {
                            esModule: false,
                            importLoaders: 2,
                            modules: {
                                namedExport: false,
                                localIdentName: '[local]-[hash:base64:5]'
                            }
                        }
                    },
                    {
                        loader: 'postcss-loader',
                        options: {
                            postcssOptions: {
                                plugins: [
                                    // LG webOS (Chrome 94): no color-mix(), see the plugin. By path:
                                    // thread-loader passes the options to its workers as data.
                                    ...(process.env.LEGACY_CSS ? [path.resolve(__dirname, 'scripts', 'postcss-color-mix-legacy.js')] : []),
                                    ['cssnano', {
                                        preset: [
                                            'advanced',
                                            {
                                                autoprefixer: {
                                                    add: true,
                                                    remove: true,
                                                    flexbox: false,
                                                    grid: false
                                                },
                                                cssDeclarationSorter: true,
                                                calc: false,
                                                colormin: false,
                                                convertValues: false,
                                                discardComments: {
                                                    removeAll: true,
                                                },
                                                discardOverridden: false,
                                                discardUnused: false,
                                                mergeIdents: false,
                                                normalizeDisplayValues: false,
                                                normalizePositions: false,
                                                normalizeRepeatStyle: false,
                                                normalizeUnicode: false,
                                                normalizeUrl: false,
                                                reduceIdents: false,
                                                reduceInitial: false,
                                                zindex: false
                                            }
                                        ]
                                    }]
                                ]
                            }
                        }
                    },
                    {
                        loader: 'less-loader',
                        options: {
                            lessOptions: {
                                strictMath: true,
                                ieCompat: false
                            }
                        }
                    }
                ]
            },
            {
                test: /\.(ttf|woff2)$/,
                exclude: /node_modules/,
                type: 'asset/resource',
                generator: {
                    filename: 'fonts/[name][ext][query]'
                }
            },
            {
                test: /\.(png|jpe?g|svg)$/,
                exclude: /node_modules/,
                resourceQuery: /inline/,
                type: 'asset/inline'
            },
            {
                test: /\.(png|jpe?g|svg)$/,
                exclude: /node_modules/,
                resourceQuery: { not: [/inline/] },
                type: 'asset/resource',
                generator: {
                    filename: 'images/[name][ext][query]'
                }
            },
            {
                test: /\.(png|svg)$/,
                include: THEME_ASSETS,
                type: 'asset/resource',
                generator: {
                    filename: 'themes/[name].[contenthash:8][ext]'
                }
            },
            {
                // .f16: the voice model of the subtitle timing.
                test: /\.(wasm|f16)$/,
                type: 'asset/resource',
                generator: {
                    filename: `${COMMIT_HASH}/binaries/[name][ext][query]`
                }
            }
        ]
    },
    resolve: {
        extensions: ['.tsx', '.ts', '.js', '.json', '.less', '.wasm'],
        alias: {
            'theme-assets': fs.existsSync(THEME_ASSETS) ? THEME_ASSETS : path.dirname(THEME_ASSETS),
            'stremio': path.resolve(__dirname, 'src'),
            'stremio-router': path.resolve(__dirname, 'src', 'router'),
            // Older TV browsers: the core without WebAssembly reference types
            // (scripts/build-core-legacy.js), chosen by the TV build scripts.
            ...(process.env.CORE_WEB_DIR ? { '@stremio/stremio-core-web': path.resolve(process.env.CORE_WEB_DIR) } : {})
        }
    },
    devServer: {
        host: '0.0.0.0',
        static: false,
        hot: false,
        server: 'https',
        liveReload: false
    },
    optimization: {
        splitChunks: {
            cacheGroups: {
                // ASS subtitle renderer (8.5 MB, loaded only for .ass subtitles): named so
                // the service worker can leave it out of the install-time precache.
                libass: {
                    test: /[\\/]@stremio[\\/]libass-wasm[\\/]/,
                    name: 'libass',
                    chunks: 'async',
                    enforce: true,
                },
            },
        },
        minimize: true,
        minimizer: [
            new TerserPlugin({
                test: /\.js$/,
                extractComments: false,
                terserOptions: {
                    ecma: 5,
                    mangle: true,
                    warnings: false,
                    output: {
                        comments: false,
                        beautify: false,
                        wrap_iife: true
                    }
                }
            })
        ]
    },
    plugins: [
        new webpack.ProgressPlugin(),
        new webpack.EnvironmentPlugin({
            SENTRY_DSN: null,
            ...env,
            SERVICE_WORKER_DISABLED: false,
            LEGACY_CSS: '',
            DEBUG: argv.mode !== 'production',
            VERSION: packageJson.version,
            COMMIT_HASH
        }),
        new webpack.ProvidePlugin({
            Buffer: ['buffer', 'Buffer']
        }),
        argv.mode === 'production' &&
            new WorkboxPlugin.GenerateSW({
                maximumFileSizeToCacheInBytes: 20000000,
                // Not precached at install: 50 languages (only one is used), the ASS
                // renderer, iOS launch images (~18 MB of ~29 MB) and seasonal theme art.
                // Scripts are cached on first use instead (runtimeCaching below), so
                // they still work offline.
                exclude: [
                    /\.map$/,
                    /^manifest.*\.js$/,
                    /\/scripts\/i18n-[^/]+\.js$/,
                    /\/scripts\/libass\.js$/,
                    /^images\/splash\//,
                    /^screenshots\//,
                    /^themes\//,
                ],
                clientsClaim: true,
                skipWaiting: false,
                runtimeCaching: [{
                    // Paths carry the commit hash, so a cached copy never goes stale.
                    urlPattern: ({ url, sameOrigin }) => sameOrigin && /\/[0-9a-f]{40}\/scripts\/[^/]+\.js$/.test(url.pathname),
                    handler: 'CacheFirst',
                    options: {
                        cacheName: 'lazy-scripts',
                        expiration: {
                            maxEntries: 10,
                            purgeOnQuotaError: true,
                        },
                    },
                }, {
                    urlPattern: /\/themes\/[^/]+\.[a-f0-9]{8}\.(png|svg)$/,
                    handler: 'CacheFirst',
                    options: {
                        cacheName: 'theme-images',
                        expiration: { maxEntries: 20 },
                    },
                }, {
                    urlPattern: /^https:\/\/(?:www\.)?gravatar\.com\/avatar\//,
                    handler: 'StaleWhileRevalidate',
                    options: {
                        cacheName: 'gravatar-images',
                        cacheableResponse: {
                            statuses: [0, 200],
                        },
                        expiration: {
                            maxEntries: 20,
                            maxAgeSeconds: 30 * 24 * 60 * 60,
                            purgeOnQuotaError: true,
                        },
                    },
                }],
            }),
        new CopyWebpackPlugin({
            patterns: [
                { from: 'assets/favicons', to: 'favicons' },
                { from: 'assets/images', to: 'images' },
                { from: 'assets/screenshots/*.webp', to: 'screenshots/[name][ext]' },
                { from: '.well-known', to: '.well-known' },
                { from: 'manifest.json', to: 'manifest.json' },
            ]
        }),
        new MiniCssExtractPlugin({
            filename: `${COMMIT_HASH}/styles/[name].css`
        }),
        new HtmlWebPackPlugin({
            template: './src/index.html',
            inject: false,
            scriptLoading: 'blocking',
            faviconsPath: 'favicons',
            imagesPath: 'images',
            coreWasmPath: `${COMMIT_HASH}/binaries/stremio_core_web_bg.wasm`,
        }),
    ].filter(Boolean)
});
