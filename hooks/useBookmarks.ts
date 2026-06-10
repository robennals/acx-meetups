"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  mergeBookmarks,
  readLocalBookmarks,
  writeLocalBookmarks,
} from "@/lib/bookmarks";

/**
 * Bookmark state backed by localStorage for instant, logged-out use. When the
 * user is signed in, bookmarks sync with the server: on load we merge local +
 * remote and push the union up; toggles write through to the API optimistically.
 */
export function useBookmarks(signedIn: boolean) {
  const [ids, setIds] = useState<Set<string>>(new Set());
  const syncedRef = useRef(false);

  useEffect(() => {
    setIds(new Set(readLocalBookmarks()));
  }, []);

  useEffect(() => {
    if (!signedIn || syncedRef.current) return;
    syncedRef.current = true;
    (async () => {
      try {
        const res = await fetch("/api/bookmarks");
        if (!res.ok) return;
        const remote = (await res.json()) as string[];
        const merged = mergeBookmarks(readLocalBookmarks(), remote);
        writeLocalBookmarks(merged);
        setIds(new Set(merged));
        // push any local-only ids up
        const toAdd = merged.filter((id) => !remote.includes(id));
        await Promise.all(
          toAdd.map((meetupId) =>
            fetch("/api/bookmarks", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ meetupId }),
            }),
          ),
        );
      } catch {
        /* offline / not signed in — keep local */
      }
    })();
  }, [signedIn]);

  const toggle = useCallback(
    (meetupId: string) => {
      setIds((prev) => {
        const next = new Set(prev);
        const adding = !next.has(meetupId);
        if (adding) next.add(meetupId);
        else next.delete(meetupId);
        writeLocalBookmarks([...next]);
        if (signedIn) {
          fetch("/api/bookmarks", {
            method: adding ? "POST" : "DELETE",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ meetupId }),
          }).catch(() => {});
        }
        return next;
      });
    },
    [signedIn],
  );

  return { ids, toggle };
}
