import { useCallback, useState } from "react";
import type { CmsSection } from "@/services/cms";

type Snapshot = {
  sections: CmsSection[];
};

const MAX = 40;

export function useBuilderHistory(initial: CmsSection[]) {
  const [past, setPast] = useState<Snapshot[]>([]);
  const [present, setPresent] = useState<Snapshot>({ sections: initial });
  const [future, setFuture] = useState<Snapshot[]>([]);

  const reset = useCallback((sections: CmsSection[]) => {
    setPast([]);
    setPresent({ sections });
    setFuture([]);
  }, []);

  const push = useCallback((sections: CmsSection[]) => {
    setPast((p) => [...p.slice(-(MAX - 1)), present]);
    setPresent({ sections });
    setFuture([]);
  }, [present]);

  const undo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const prev = p[p.length - 1];
      if (!prev) return p;
      setFuture((f) => [present, ...f]);
      setPresent(prev);
      return p.slice(0, -1);
    });
  }, [present]);

  const redo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const [next, ...rest] = f;
      if (!next) return f;
      setPast((p) => [...p, present]);
      setPresent(next);
      return rest;
    });
  }, [present]);

  return {
    sections: present.sections,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    push,
    reset,
    undo,
    redo,
  };
}
