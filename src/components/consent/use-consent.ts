"use client";

import { useSyncExternalStore } from "react";
import { consentNow, consentOnServer, subscribeConsent } from "@/lib/consent";

export const useConsent = () => useSyncExternalStore(subscribeConsent, consentNow, consentOnServer);
