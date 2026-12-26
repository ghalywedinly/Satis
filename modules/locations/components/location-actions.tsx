"use client";

import { Archive, ArchiveRestore } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { ConfirmAction } from "@/components/forms/confirm-action";
import { Button } from "@/components/ui/button";
import { setLocationArchived } from "../actions";
import { LocationDialog, type LocationValues } from "./location-dialog";

/** Edit and archive buttons for an active location's card. */
export function LocationActions({ location }: { location: LocationValues }) {
  const t = useTranslations("locations");
  const locale = useLocale();
  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <LocationDialog location={location} />
      <ConfirmAction
        trigger={
          <Button variant="ghost" size="icon-sm" aria-label={t("archiveNamed", { name: location.name })}>
            <Archive aria-hidden strokeWidth={1.75} />
          </Button>
        }
        title={t("archiveNamed", { name: location.name })}
        description={t("archiveConfirm")}
        confirmLabel={t("archive")}
        cancelLabel={t("cancel")}
        onConfirm={() => setLocationArchived(locale, location.id, true)}
      />
    </div>
  );
}

/** Brings an archived location back. */
export function RestoreLocationButton({ id, name }: { id: string; name: string }) {
  const t = useTranslations("locations");
  const locale = useLocale();
  return (
    <Button variant="outline" aria-label={t("restoreNamed", { name })} onClick={() => setLocationArchived(locale, id, false)}>
      <ArchiveRestore aria-hidden strokeWidth={1.75} />
      {t("restore")}
    </Button>
  );
}
