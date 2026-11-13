#!/usr/bin/env node

const path = require('path');
const { createRequestHandler } = require('expo-server/adapter/express');

const express = require('express');
const compression = require('compression');
const morgan = require('morgan');

const CLIENT_BUILD_DIR = path.join(process.cwd(), 'serve/client');
const SERVER_BUILD_DIR = path.join(process.cwd(), 'serve/server');

const app = express();

app.use(compression());

app.disable('x-powered-by');

// The app holds a cookie session, so it must not be framed by other sites
app.use((req: any, res: any, next: any) => {
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader(
        'Content-Security-Policy',
        "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'"
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    // Browsers ignore it over plain HTTP, so it is harmless in local development
    res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
    next();
});

// Bundles under /_expo/static have content hashes in their names, so they never change
app.use(
    '/_expo/static',
    express.static(path.join(CLIENT_BUILD_DIR, '_expo/static'), {
        maxAge: '1y',
        immutable: true,
    })
);

app.use(
    express.static(CLIENT_BUILD_DIR, {
        maxAge: '1h',
        extensions: ['html'],
        setHeaders: (res: any, filePath: string) => {
            // HTML references the hashed bundles and must be revalidated after every deploy
            if (filePath.endsWith('.html')) {
                res.setHeader('Cache-Control', 'no-cache');
            }
        },
    })
);

app.use(morgan('tiny'));

// Server-rendered routes are HTML as well
app.use((req: any, res: any, next: any) => {
    res.setHeader('Cache-Control', 'no-cache');
    next();
});

app.all(
    '*',
    createRequestHandler({
        build: SERVER_BUILD_DIR,
    })
);
const port = process.env.PORT || 9090;

app.listen(port, () => {
    console.log(`Express server listening on port ${port}`);
});
