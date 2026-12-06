import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
export function usePrivateImage(path: string | undefined) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    setUrl(undefined);
    if (!path) return;
    if (!/^[0-9a-f-]{36}\//.test(path)) {
      setUrl(path);
      return;
    }
    let cancelled = false;
    let objectUrl = "";
    void supabase.storage
      .from("student-media")
      .download(path)
      .then(({ data }) => {
        if (data && !cancelled) {
          objectUrl = URL.createObjectURL(data);
          setUrl(objectUrl);
        }
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path]);
  return url;
}
