"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchMe } from "@/lib/demo";

export function HeaderAuthLink() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchMe(controller.signal)
      .then((me) => setAuthenticated(me.authenticated))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setAuthenticated(false);
      });
    return () => controller.abort();
  }, []);

  if (authenticated === null) {
    return (
      <Link href="/login" className="btn btn-line min-h-11 px-4 text-[0.95rem]">
        Log in
      </Link>
    );
  }

  return authenticated ? (
    <Link href="/profile" className="btn btn-line min-h-11 px-4 text-[0.95rem]">
      My profile
    </Link>
  ) : (
    <Link href="/login" className="btn btn-line min-h-11 px-4 text-[0.95rem]">
      Log in
    </Link>
  );
}
