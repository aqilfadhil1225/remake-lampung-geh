"use client";

import { useEffect, useRef } from "react";

export function ArticleViewBeacon({ articleId }: { articleId: string }) {
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    void fetch(`/api/articles/${articleId}/view`, {
      method: "POST",
      keepalive: true,
    }).catch(() => {});
  }, [articleId]);

  return null;
}
