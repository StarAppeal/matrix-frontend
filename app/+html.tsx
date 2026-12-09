import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import { type PropsWithChildren } from 'react';

import { lightColors, darkColors } from '@/src/core/colors';
import en from '@/src/i18n/locales/en.json';

// Link previews need absolute URLs; without one (e.g. in dev) the URL and the image are left out
const SITE_URL = process.env.EXPO_PUBLIC_SITE_URL?.replace(/\/$/, '');

export default function Root({ children }: PropsWithChildren) {
    const lightBg = lightColors.background;
    const darkBg = darkColors.background;
    const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();

    return (
        <html lang="en" {...htmlAttributes}>
        <head>
            <meta charSet="utf-8" />
            <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
            <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
            <title>LED Matrix</title>
            {/* Nothing is rendered on the server, so link previews only see what is in this shell.
                data-rh lets the pages' own description replace this one in the browser. */}
            <meta name="description" content={en.landing.metaDescription} data-rh="true" />
            <meta property="og:type" content="website" />
            <meta property="og:site_name" content="LED Matrix" />
            <meta property="og:title" content={en.landing.pageTitle} />
            <meta property="og:description" content={en.landing.metaDescription} />
            {SITE_URL && (
                <>
                    <meta property="og:url" content={SITE_URL} />
                    <meta property="og:image" content={`${SITE_URL}/og-image.jpg`} />
                    <meta property="og:image:width" content="1200" />
                    <meta property="og:image:height" content="630" />
                    <meta property="og:image:alt" content={en.landing.title} />
                    <meta name="twitter:card" content="summary_large_image" />
                </>
            )}
            <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48" />
            <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
            <script
                dangerouslySetInnerHTML={{
                    __html: `
              (function() {
                try {
                  let isDark = false;
                  let stored = localStorage.getItem('theme-storage');
                  if (stored) {
                    let parsed = JSON.parse(stored);
                    if (parsed && parsed.state) {
                      isDark = parsed.state.isDark;
                    }
                  } else {
                    isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  }

                  let color = isDark ? '${darkBg}' : '${lightBg}';
                  document.documentElement.style.setProperty('background-color', color, 'important');
                  
                } catch (e) {
                    console.error('Splash script failed', e);
                }
              })();
            `,
                }}
            />
            <ScrollViewStyleReset />
            {headNodes}
        </head>
        <body {...bodyAttributes}>
            {children}
            {bodyNodes}
        </body>
        </html>
    );
}