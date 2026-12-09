import { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { FrameSource, SidecarStatus } from "@/src/hooks/useSidecarFrames";
import { usePageVisible } from "@/src/hooks/usePageVisible";
import { DemoFrames, loadDemoFrames } from "@/src/utils/demoFrames";

export function usePrefersReducedMotion() {
    const [reduced, setReduced] = useState(false);
    useEffect(() => {
        if (Platform.OS !== "web" || typeof window === "undefined" || !window.matchMedia) return;
        const query = window.matchMedia("(prefers-reduced-motion: reduce)");
        const update = () => setReduced(query.matches);
        update();
        query.addEventListener("change", update);
        return () => query.removeEventListener("change", update);
    }, []);
    return reduced;
}

/** Plays the recorded demo loop into a FrameSource, like useSidecarFrames does with live frames. Web only. */
export function useDemoFrames(enabled: boolean) {
    const [source] = useState(() => new FrameSource());
    const [demo, setDemo] = useState<DemoFrames | null>(null);
    const [failed, setFailed] = useState(false);
    const indexRef = useRef(0);
    const visible = usePageVisible();
    const reducedMotion = usePrefersReducedMotion();

    useEffect(() => {
        if (Platform.OS !== "web") return;
        let cancelled = false;
        loadDemoFrames()
            .then((loaded) => {
                if (cancelled) return;
                setDemo(loaded);
                source.push(loaded.frames[0]);
            })
            .catch(() => {
                if (!cancelled) setFailed(true);
            });
        return () => {
            cancelled = true;
        };
    }, [source]);

    useEffect(() => {
        if (!demo || !enabled || !visible || reducedMotion) return;
        const timer = setInterval(() => {
            indexRef.current = (indexRef.current + 1) % demo.frames.length;
            source.push(demo.frames[indexRef.current]);
        }, 1000 / demo.fps);
        return () => clearInterval(timer);
    }, [demo, enabled, visible, reducedMotion, source]);

    const status: SidecarStatus = failed ? "unavailable" : demo ? "live" : "connecting";
    return { source, status, hasFrame: !!demo };
}
