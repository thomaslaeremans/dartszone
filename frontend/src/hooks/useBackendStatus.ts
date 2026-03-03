import { useEffect, useState } from "react";

export function useBackendStatus(interval = 10000) {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const check = async () => {
      try {
        const res = await fetch("http://127.0.0.1:8000/api/health", {
          method: "GET",
        });
        setOnline(res.ok);
      } catch {
        setOnline(false);
      }
    };

    check(); // eerste check meteen
    const id = setInterval(check, interval);

    return () => clearInterval(id);
  }, [interval]);

  return online;
}