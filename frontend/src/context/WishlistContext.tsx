"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  type ReactNode
} from "react";

import { useAuth } from "./AuthContext";

const API =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:3001";

const STORAGE_KEY = "nexora-guest-wishlist-v1";
const GUEST_LIMIT = 200;

type WishlistState = {
  scope: string;
  ids: string[];
  ready: boolean;
};

type WishlistContextType = {
  ids: string[];
  count: number;
  ready: boolean;
  busy: boolean;
  error: string;
  isSaved: (id: string) => boolean;
  toggle: (id: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  reload: () => void;
};

const WishlistContext =
  createContext<WishlistContextType | null>(null);

function validId(id: unknown): id is string {
  return (
    typeof id === "string" &&
    /^[a-f0-9]{24}$/.test(id)
  );
}

function readGuest(): string[] {
  const raw = localStorage.getItem(STORAGE_KEY);

  if (!raw) return [];

  let data: unknown;

  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }

  if (!Array.isArray(data)) return [];

  return [...new Set(
    data.filter(validId)
  )].slice(0, GUEST_LIMIT);
}

function writeGuest(ids: string[]) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(ids)
  );
}

function extractIds(data: unknown): string[] {
  if (
    !data ||
    typeof data !== "object" ||
    !("products" in data) ||
    !Array.isArray(data.products)
  ) {
    throw new Error("Invalid wishlist response");
  }

  const ids: string[] = [];

  for (const product of data.products) {
    if (
      !product ||
      typeof product !== "object" ||
      !validId(product._id)
    ) {
      throw new Error("Invalid wishlist product");
    }

    ids.push(product._id);
  }

  return [...new Set(ids)];
}

export function WishlistProvider({
  children
}: {
  children: ReactNode;
}) {
  const { user, token } = useAuth();

  const scope =
    user && token ? user.id : "guest";

  const [state, setState] =
    useState<WishlistState>({
      scope: "",
      ids: [],
      ready: false
    });

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  const generation = useRef(0);
  const lock = useRef(false);

  const ready =
    state.scope === scope && state.ready;

  const ids = ready ? state.ids : [];

  const reload = useCallback(() => {
    setRevision(value => value + 1);
  }, []);

  useEffect(() => {
    const current = ++generation.current;
    const controller = new AbortController();

    async function synchronize() {
      setError("");
      setBusy(false);
      lock.current = false;

      setState({
        scope,
        ids: [],
        ready: false
      });

      try {
        const guest = readGuest();

        if (!token || scope === "guest") {
          setState({
            scope,
            ids: guest,
            ready: true
          });

          return;
        }

        const merging = guest.length > 0;

        const endpoint = merging
          ? "/api/wishlist/merge"
          : "/api/wishlist";

        const response = await fetch(
          `${API}${endpoint}`,
          {
            method: merging ? "POST" : "GET",

            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json"
            },

            ...(merging
              ? {
                  body: JSON.stringify({
                    productIds: guest
                  })
                }
              : {}),

            cache: "no-store",
            signal: controller.signal
          }
        );

        if (!response.ok) {
          throw new Error(
            `Wishlist request failed: ${response.status}`
          );
        }

        const data: unknown = await response.json();
        const savedIds = extractIds(data);

        if (
          controller.signal.aborted ||
          current !== generation.current
        ) {
          return;
        }

        if (merging) {
          const latestGuest = readGuest();

          const remainingGuest = latestGuest.filter(
            id => !guest.includes(id)
          );

          writeGuest(remainingGuest);
        }

        setState({
          scope,
          ids: savedIds,
          ready: true
        });

      } catch {
        if (
          !controller.signal.aborted &&
          current === generation.current
        ) {
          setError(
            "Wishlist synchronization failed. Please retry."
          );
        }
      }
    }

    void synchronize();

    return () => {
      controller.abort();
      generation.current = current + 1;
    };

  }, [scope, token, revision]);

  useEffect(() => {
    if (scope !== "guest") return;

    function handleStorage(event: StorageEvent) {
      if (
        event.key !== STORAGE_KEY &&
        event.key !== null
      ) return;

      try {
        setState({
          scope: "guest",
          ids: readGuest(),
          ready: true
        });
      } catch {
        setError(
          "Unable to access browser wishlist storage."
        );
      }
    }

    window.addEventListener(
      "storage",
      handleStorage
    );

    return () => {
      window.removeEventListener(
        "storage",
        handleStorage
      );
    };
  }, [scope]);

  async function change(
    id: string,
    forceRemove = false
  ) {
    if (
      !ready ||
      lock.current ||
      !validId(id)
    ) return;

    const current = generation.current;

    lock.current = true;
    setBusy(true);
    setError("");

    try {
      const existingIds =
        scope === "guest" ? readGuest() : ids;

      const removing =
        forceRemove || existingIds.includes(id);

      const next = removing
        ? existingIds.filter(item => item !== id)
        : [...new Set([...existingIds, id])];

      if (
        scope === "guest" &&
        next.length > GUEST_LIMIT
      ) {
        throw new Error("Guest wishlist limit reached.");
      }

      if (token && scope !== "guest") {
        const response = await fetch(
          `${API}/api/wishlist/${id}`,
          {
            method: removing ? "DELETE" : "PUT",

            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        if (!response.ok) {
          throw new Error(
            `Wishlist update failed: ${response.status}`
          );
        }

      } else {
        writeGuest(next);
      }

      if (current === generation.current) {
        setState({
          scope,
          ids: next,
          ready: true
        });
      }

    } catch (cause) {
      if (current === generation.current) {
        setError(
          cause instanceof Error &&
          cause.message === "Guest wishlist limit reached."
            ? cause.message
            : "Unable to update wishlist. Please retry."
        );
      }

    } finally {
      if (current === generation.current) {
        lock.current = false;
        setBusy(false);
      }
    }
  }

  return (
    <WishlistContext.Provider
      value={{
        ids,
        count: ids.length,
        ready,
        busy,
        error,
        isSaved: id => ids.includes(id),
        toggle: id => change(id),
        remove: id => change(id, true),
        reload
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);

  if (!context) {
    throw new Error(
      "useWishlist must be used inside WishlistProvider"
    );
  }

  return context;
}
