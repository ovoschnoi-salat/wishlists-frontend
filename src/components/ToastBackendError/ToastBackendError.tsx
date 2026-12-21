import type {FC} from "react";
import {Button} from "@telegram-apps/telegram-ui";
import {useTranslation} from "react-i18next";

interface Props {
  error: unknown;
}

export const ToastBackendError: FC<Props> = ({error}) => {
  const {t} = useTranslation();
  const details = typeof error === "object" && error !== null ? error : {};
  const code = "subcode" in details && typeof details.subcode === "number" ? details.subcode : undefined;
  const msg = code === undefined
    ? t("backendErrors.generic")
    : t([`backendErrors.codes.${code}`, "backendErrors.generic"]);

  const copyMsg = JSON.stringify(error);

  if (!copyMsg) {
    return msg;
  }

  return <div className="flex justify-center place-items-center gap-2">
    <span>{msg}</span>
    <div className="flex place-items-center">
      <Button onClick={() => {
        void navigator.clipboard?.writeText(copyMsg).catch(() => undefined);
      }}>
        {t("backendErrors.copy")}
      </Button>
    </div>
  </div>;
}