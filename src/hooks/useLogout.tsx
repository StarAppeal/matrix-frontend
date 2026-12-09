import React, { useState } from "react";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/src/stores/authStore";
import { isGuestUser } from "@/src/model/User";
import ConfirmDialog from "@/src/components/ConfirmDialog";

/**
 * Logging out a guest ends the demo for good (the backend deletes it), so guests confirm first.
 * Render `confirmDialog` next to the button that calls `requestLogout`.
 */
export function useLogout() {
    const { t } = useTranslation();
    const router = useRouter();
    const logout = useAuth((s) => s.logout);
    const isGuest = useAuth((s) => isGuestUser(s.authenticatedUser));
    const [confirming, setConfirming] = useState(false);

    const doLogout = () => {
        setConfirming(false);
        // A guest has no account to log back into
        const target = isGuest ? "/welcome" : "/login";
        logout().then(() => router.replace(target));
    };

    const requestLogout = () => (isGuest ? setConfirming(true) : doLogout());

    const confirmDialog = isGuest ? (
        <ConfirmDialog
            isVisible={confirming}
            title={t("guest.endConfirm.title")}
            description={t("guest.endConfirm.description")}
            confirmLabel={t("guest.endConfirm.confirm")}
            destructive
            onConfirm={doLogout}
            onCancel={() => setConfirming(false)}
        />
    ) : null;

    return { requestLogout, confirmDialog, isGuest };
}
