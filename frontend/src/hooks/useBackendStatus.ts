import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export function useBackendStatus(interval = 10000) {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const check = async () => {
      try {
        const res = await fetch(`${API_URL}/api/health`, {
          method: "GET",
        });
        setOnline(res.ok);
      } catch {
        setOnline(false);
      }
    };

    check();
    const id = setInterval(check, interval);

    return () => clearInterval(id);
  }, [interval]);

  return online;
}