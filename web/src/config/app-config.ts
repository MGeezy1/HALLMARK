import { t } from "@/i18n";

import packageJson from "../../package.json";

const currentYear = new Date().getFullYear();

export const APP_CONFIG = {
  name: "Saint Nick",
  version: packageJson.version,
  copyright: `© ${currentYear}, Saint Nick.`,
  meta: {
    title: t("Saint Nick — Autonomous Penetration Testing Console"),
    description: t("Console for the LLM-driven autonomous penetration testing system"),
  },
};
