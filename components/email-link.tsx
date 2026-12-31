"use client";

import { useEffect } from "react";

/** Invites sent from Supabase open the home page. Pass them on to the page that can read them. */
export function EmailLink() {
  useEffect(() => {
    if (/[#&](access_token|error_code)=/.test(window.location.hash)) {
      window.location.replace(`/auth/open${window.location.hash}`);
    }
  }, []);
  return null;
}
