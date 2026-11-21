import React from "react";
import Head from "expo-router/head";
import { useTranslation } from "react-i18next";

export default function PageTitle({ title }: { title: string }) {
    const { t } = useTranslation();
    return (
        <Head>
            <title>{t("common.pageTitle", { page: title })}</title>
        </Head>
    );
}
