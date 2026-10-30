import React from "react";
import "../global.css";
import "../src/i18n";

import {ThemeProvider} from "@/src/context/ThemeProvider";
import CustomStack from "@/src/core/Stack";

export default function Layout() {
    return (
        <ThemeProvider>
            <CustomStack />
        </ThemeProvider>
    );
}
