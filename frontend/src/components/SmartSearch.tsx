"use client";

import {
  useState,
  useEffect,
  useRef,
  useId,
  type KeyboardEvent
} from "react";

import Image from "next/image";
import { useRouter } from "next/navigation";

import {
  Search,
  Clock3,
  TrendingUp,
  ArrowUpRight,
  X,
  Loader2
} from "lucide-react";

type Suggestion = {
  _id: string;
  name: string;
  category: string;
  price: number;
  image: string;
  emoji?: string;
  stock: number;
};

type TrendingTerm = {
  term: string;
  count: number;
};

type Props = {
  value: string;
  onChange: (value: string) => void;
  onSearch?: (value: string) => void;
  placeholder?: string;
};

const API =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:3001";

const HISTORY_KEY =
  "nexora-search-history-v1";

function readHistory(): string[] {
  try {
    const raw = localStorage.getItem(
      HISTORY_KEY
    );

    const data = raw ? JSON.parse(raw) : [];

    return Array.isArray(data)
      ? data.filter(
          item => typeof item === "string"
        ).slice(0, 8)
      : [];

  } catch {
    return [];
  }
}

export default function SmartSearch({
  value,
  onChange,
  onSearch,
  placeholder = "Search for products..."
}: Props) {

  const router = useRouter();

  const rootRef =
    useRef<HTMLDivElement>(null);

  const inputRef =
    useRef<HTMLInputElement>(null);

  const listId = useId();

  const [open, setOpen] = useState(false);

  const [suggestions, setSuggestions] =
    useState<Suggestion[]>([]);

  const [history, setHistory] =
    useState<string[]>([]);

  const [trending, setTrending] =
    useState<TrendingTerm[]>([]);

  const [trendingSource, setTrendingSource] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [active, setActive] =
    useState(-1);

  const query = value.trim();

  const showSuggestions =
    query.length >= 2;

  useEffect(() => {
    function handleOutside(
      event: MouseEvent
    ) {
      if (
        rootRef.current &&
        !rootRef.current.contains(
          event.target as Node
        )
      ) {
        setOpen(false);
      }
    }

    document.addEventListener(
      "mousedown",
      handleOutside
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutside
      );
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    const controller =
      new AbortController();

    async function loadTrending() {
      try {
        const response = await fetch(
          `${API}/api/search/trending`,
          {
            signal: controller.signal,
            cache: "no-store"
          }
        );

        if (!response.ok) return;

        const data = await response.json();

        if (!controller.signal.aborted) {
          setTrending(data.trending || []);
          setTrendingSource(data.source || "");
        }

      } catch {
        // Search remains available.
      }
    }

    loadTrending();

    return () => controller.abort();

  }, [open]);

  useEffect(() => {
    if (!open || query.length < 2) {
      return;
    }

    const controller =
      new AbortController();

    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API}/api/search/suggestions?q=${encodeURIComponent(query)}`,
          {
            signal: controller.signal,
            cache: "no-store"
          }
        );

        if (!response.ok) {
          throw new Error(
            "Suggestions unavailable"
          );
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setSuggestions(
            data.suggestions || []
          );

          setActive(-1);
        }

      } catch {
        if (!controller.signal.aborted) {
          setSuggestions([]);
          setError(
            "Suggestions temporarily unavailable."
          );
        }

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }

    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };

  }, [query, open]);

  function saveSearch(term: string) {
    const clean = term.trim();

    if (clean.length < 2) return;

    const next = [
      clean,
      ...readHistory().filter(
        item =>
          item.toLowerCase() !==
          clean.toLowerCase()
      )
    ].slice(0, 8);

    setHistory(next);

    try {
      localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify(next)
      );
    } catch {
      // Local storage may be unavailable.
    }

    void fetch(
      `${API}/api/search/track`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          term: clean
        })
      }
    ).catch(() => {});
  }

  function submitSearch(term: string) {
    const clean = term.trim();

    if (!clean) return;

    saveSearch(clean);

    onChange(clean);
    onSearch?.(clean);

    setOpen(false);
    setActive(-1);

    inputRef.current?.blur();
  }

  function openProduct(
    product: Suggestion
  ) {
    saveSearch(product.name);

    setOpen(false);

    router.push(
      `/products/${product._id}`
    );
  }

  function clearHistory() {
    setHistory([]);

    try {
      localStorage.removeItem(
        HISTORY_KEY
      );
    } catch {
      // Local storage may be unavailable.
    }
  }

  const options = showSuggestions
    ? suggestions.map(product => ({
        label: product.name,
        action: () => openProduct(product)
      }))
    : [
        ...history.map(term => ({
          label: term,
          action: () => submitSearch(term)
        })),
        ...trending.map(item => ({
          label: item.term,
          action: () =>
            submitSearch(item.term)
        }))
      ];

  function handleKeyDown(
    event: KeyboardEvent<HTMLInputElement>
  ) {
    if (event.key === "Escape") {
      setOpen(false);
      setActive(-1);
      return;
    }

    if (event.key === "Tab") {
      setOpen(false);
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();

      setOpen(true);

      setActive(current =>
        Math.min(
          current + 1,
          options.length - 1
        )
      );

      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();

      setActive(current =>
        Math.max(current - 1, -1)
      );

      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();

      if (
        open &&
        active >= 0 &&
        options[active]
      ) {
        options[active].action();
      } else {
        submitSearch(value);
      }
    }
  }

  return (
    <div
      ref={rootRef}
      className="relative w-full min-w-0"
    >
      <div className="flex items-center gap-3 rounded-full border border-gray-200 bg-white px-4 py-3 text-gray-900 focus-within:border-emerald-800">
        <Search
          size={19}
          className="shrink-0 text-gray-500"
        />

        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label="Search products"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-controls={listId}
          aria-activedescendant={
            open && active >= 0
              ? `${listId}-${active}`
              : undefined
          }
          autoComplete="off"
          maxLength={80}
          value={value}
          placeholder={placeholder}
          onFocus={() => {
            setHistory(readHistory());
            setOpen(true);
            setActive(-1);
          }}
          onChange={event => {
            onChange(event.target.value);
            setSuggestions([]);
            setLoading(
              event.target.value.trim().length >= 2
            );
            setError("");
            setOpen(true);
            setActive(-1);
          }}
          onKeyDown={handleKeyDown}
          className="w-full min-w-0 bg-transparent text-sm outline-none"
        />

        {value && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              onChange("");
              setSuggestions([]);
              setActive(-1);
              setLoading(false);
              setOpen(true);
              inputRef.current?.focus();
            }}
          >
            <X
              size={17}
              className="text-gray-500"
            />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[420px] min-w-0 overflow-y-auto rounded-2xl border border-gray-200 bg-white p-3 text-gray-900 shadow-xl">

          <div
            id={listId}
            role="listbox"
            aria-label="Search suggestions"
          >
            {showSuggestions ? (
              <>
                <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Product suggestions
                </p>

                {loading && (
                  <div className="flex items-center gap-2 p-3 text-sm text-gray-500">
                    <Loader2
                      size={17}
                      className="animate-spin"
                    />
                    Searching...
                  </div>
                )}

                {error && (
                  <p className="p-3 text-sm text-gray-500">
                    {error}
                  </p>
                )}

                {!loading &&
                  !error &&
                  suggestions.length === 0 && (
                    <p className="p-3 text-sm text-gray-500">
                      No matching products found.
                    </p>
                  )}

                {suggestions.map(
                  (product, index) => (
                    <button
                      key={product._id}
                      id={`${listId}-${index}`}
                      type="button"
                      role="option"
                      aria-selected={active === index}
                      onMouseEnter={() =>
                        setActive(index)
                      }
                      onClick={() =>
                        openProduct(product)
                      }
                      className={`flex w-full items-center gap-3 rounded-xl p-2 text-left transition ${
                        active === index
                          ? "bg-emerald-50"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100">
                        {product.image ? (
                          <Image
                            src={product.image}
                            alt={product.name}
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        ) : (
                          <span className="text-xl">
                            {product.emoji || "📦"}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {product.name}
                        </p>

                        <p className="truncate text-xs text-gray-500">
                          {product.category}
                        </p>
                      </div>

                      <span className="shrink-0 text-sm font-semibold text-emerald-900">
                        ₹{product.price.toLocaleString("en-IN")}
                      </span>
                    </button>
                  )
                )}
              </>
            ) : (
              <>
                {history.length > 0 && (
                  <div className="mb-3">
                    <div className="mb-2 flex items-center justify-between px-2">
                      <p className="text-xs font-semibold uppercase text-gray-500">
                        Recent searches
                      </p>

                      <button
                        type="button"
                        onClick={clearHistory}
                        className="text-xs font-medium text-emerald-800"
                      >
                        Clear
                      </button>
                    </div>

                    {history.map(
                      (term, index) => (
                        <button
                          key={term}
                          id={`${listId}-${index}`}
                          type="button"
                          role="option"
                          aria-selected={active === index}
                          onMouseEnter={() =>
                            setActive(index)
                          }
                          onClick={() =>
                            submitSearch(term)
                          }
                          className={`flex w-full items-center gap-3 rounded-lg p-2 text-left text-sm ${
                            active === index
                              ? "bg-emerald-50"
                              : "hover:bg-gray-50"
                          }`}
                        >
                          <Clock3
                            size={16}
                            className="text-gray-400"
                          />

                          <span className="flex-1">
                            {term}
                          </span>

                          <ArrowUpRight
                            size={15}
                            className="text-gray-400"
                          />
                        </button>
                      )
                    )}
                  </div>
                )}

                <p className="mb-2 px-2 text-xs font-semibold uppercase text-gray-500">
                  {trendingSource === "catalogue-fallback"
                    ? "Popular categories"
                    : "Trending searches"}
                </p>

                {trending.map(
                  (item, index) => {
                    const position =
                      history.length + index;

                    return (
                      <button
                        key={item.term}
                        id={`${listId}-${position}`}
                        type="button"
                        role="option"
                        aria-selected={
                          active === position
                        }
                        onMouseEnter={() =>
                          setActive(position)
                        }
                        onClick={() =>
                          submitSearch(item.term)
                        }
                        className={`flex w-full items-center gap-3 rounded-lg p-2 text-left text-sm ${
                          active === position
                            ? "bg-emerald-50"
                            : "hover:bg-gray-50"
                        }`}
                      >
                        <TrendingUp
                          size={16}
                          className="text-emerald-700"
                        />

                        <span className="flex-1 capitalize">
                          {item.term}
                        </span>

                        <ArrowUpRight
                          size={15}
                          className="text-gray-400"
                        />
                      </button>
                    );
                  }
                )}
              </>
            )}
          </div>

          {showSuggestions && (
            <button
              type="button"
              onClick={() =>
                submitSearch(value)
              }
              className="mt-3 w-full rounded-xl bg-[#103e30] px-4 py-3 text-sm font-semibold text-white"
            >
              Search for &quot;{query}&quot;
            </button>
          )}

          <div className="mt-3 hidden border-t pt-2 text-center text-[10px] text-gray-400 sm:block">
            Arrow keys to navigate · Enter to select · Esc to close
          </div>
        </div>
      )}
    </div>
  );
}
