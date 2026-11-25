import { useCallback } from "react";

import { useLocation, useNavigate } from "react-router";

/**
 * Returns a handler for "back" buttons: goes to the previous page inside the app
 * (e.g. back to the work order the user came from) or, when the page was opened
 * directly (a link, a reload, a new tab), to the given fallback route.
 */
export function useGoBack(fallback: string): () => void {
  const navigate = useNavigate();
  const location = useLocation();

  return useCallback(() => {
    // React Router gives the first entry of a session the key "default":
    // there is no in-app page to return to.
    if (location.key !== "default") {
      navigate(-1);
    } else {
      navigate(fallback);
    }
  }, [fallback, location.key, navigate]);
}
