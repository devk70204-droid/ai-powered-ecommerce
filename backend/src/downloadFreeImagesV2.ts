import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "node:path";
import {
  mkdirSync,
  existsSync,
  readFileSync,
  writeFileSync
} from "node:fs";
import { createHash } from "node:crypto";
import Product from "./models/Product";

dotenv.config();

const DIR = path.resolve(
  "../frontend/public/products/catalogue-v2"
);

const OLD_MANIFEST = "src/data/image-manifest.json";
const MANIFEST = "src/data/image-manifest-v2.json";

const AGENT =
  "NexoraCatalogue/2.0 (https://github.com/devk70204-droid/ai-powered-ecommerce)";

type Candidate = {
  url: string;
  source: string;
  title: string;
  provider: string;
  photographer: string;
  license: string;
  licenseUrl: string;
  score: number;
};

type RecordItem = {
  productId: string;
  productName: string;
  image: string;
  source: string;
  provider: string;
  photographer: string;
  license: string;
  licenseUrl: string;
  matchedTitle: string;
  score: number;
  approved: boolean;
  hash?: string;
};

type DummyProduct = {
  title: string;
  category: string;
  thumbnail: string;
  images: string[];
};

const pause = (ms: number) =>
  new Promise(resolve => setTimeout(resolve, ms));

function readJson(file: string) {
  return JSON.parse(
    readFileSync(file, "utf8").replace(/^\uFEFF/, "")
  );
}

function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/<[^>]*>/g, " ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const ignored = new Set([
  "premium", "classic", "modern", "compact",
  "portable", "minimal", "everyday", "adjustable",
  "textured", "relaxed", "tailored", "professional",
  "set", "pair", "style", "the", "and", "with",
  "for", "file", "jpg", "jpeg", "png", "webp"
]);

function tokens(value: string) {
  return [...new Set(
    normalize(value)
      .split(" ")
      .filter(word =>
        word.length > 2 && !ignored.has(word)
      )
      .map(word =>
        word.length > 4 && word.endsWith("s")
          ? word.slice(0, -1)
          : word
      )
  )];
}

function similarity(query: string, title: string) {
  const a = tokens(query);
  const b = tokens(title);

  if (!a.length || !b.length) return 0;

  const common = a.filter(word => b.includes(word)).length;

  const coverage = common / a.length;
  const precision = common / b.length;

  return coverage * 0.75 + precision * 0.25;
}

const categoryTerms: Record<string, string[]> = {
  "Electronics": [
    "electronic", "computer", "digital", "usb",
    "camera", "device", "wireless", "audio"
  ],
  "Men's Fashion": [
    "shirt", "trousers", "clothing", "men",
    "jacket", "sweater", "jeans"
  ],
  "Women's Fashion": [
    "dress", "women", "skirt", "blouse",
    "clothing", "kurti", "top"
  ],
  "Accessories": [
    "bag", "watch", "wallet", "necklace",
    "belt", "scarf", "accessory"
  ],
  "Home & Living": [
    "home", "furniture", "lamp", "decor",
    "kitchen", "household", "shelf"
  ],
  "Beauty & Personal Care": [
    "cosmetic", "beauty", "cream", "shampoo",
    "perfume", "lotion", "hair"
  ],
  "Sports & Fitness": [
    "sport", "fitness", "exercise", "gym",
    "training", "equipment"
  ],
  "Footwear": [
    "shoe", "sneaker", "boot", "sandal",
    "footwear", "loafer"
  ]
};

const dummyCategories: Record<string, string[]> = {
  "Electronics": [
    "mobile-accessories", "laptops",
    "smartphones", "tablets"
  ],
  "Men's Fashion": ["mens-shirts"],
  "Women's Fashion": ["womens-dresses", "tops"],
  "Accessories": [
    "mens-watches", "womens-watches",
    "womens-bags", "womens-jewellery", "sunglasses"
  ],
  "Home & Living": [
    "furniture", "home-decoration",
    "kitchen-accessories"
  ],
  "Beauty & Personal Care": [
    "beauty", "fragrances", "skin-care"
  ],
  "Sports & Fitness": ["sports-accessories"],
  "Footwear": ["mens-shoes", "womens-shoes"]
};

function unwanted(title: string) {
  return /\b(diagram|drawing|logo|map|museum exhibit|passport stamp|train carriage|sample tin|cafe|restaurant|advertisement)\b/i
    .test(title);
}

async function getJson(url: string) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": AGENT,
      Accept: "application/json"
    },
    signal: AbortSignal.timeout(25000)
  });

  if (response.status === 429) {
    throw new Error("RATE_LIMIT");
  }

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = await response.json();

  if (data.error) {
    throw new Error(
      `API error: ${data.error.code || "unknown"}`
    );
  }

  return data;
}

async function commonsSearch(
  query: string,
  category: string
): Promise<Candidate[]> {

  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: `${query} filetype:bitmap`,
    gsrnamespace: "6",
    gsrlimit: "12",
    prop: "imageinfo",
    iiprop: "url|mime|extmetadata",
    iiurlwidth: "700",
    format: "json",
    formatversion: "2"
  });

  const data = await getJson(
    `https://commons.wikimedia.org/w/api.php?${params}`
  );

  const results: Candidate[] = [];

  for (const page of data.query?.pages || []) {
    const info = page.imageinfo?.[0];

    if (!info) continue;

    if (![
      "image/jpeg", "image/png", "image/webp"
    ].includes(info.mime)) continue;

    const meta = info.extmetadata || {};

    const title = String(page.title || "")
      .replace(/^File:/i, "")
      .replace(/\.[^.]+$/, "");

    if (unwanted(title)) continue;

    const license = String(
      meta.LicenseShortName?.value || ""
    ).replace(/<[^>]*>/g, "").trim();

    if (!/^(CC BY(?:-SA)? [1-4]\.0|CC0(?: 1\.0)?|Public domain)$/i
      .test(license)) continue;

    const base = similarity(query, title);

    if (base < 0.55) continue;

    const description = normalize(
      `${title} ${meta.ImageDescription?.value || ""}`
    );

    const bonus = (categoryTerms[category] || [])
      .some(term => description.includes(term))
      ? 0.05 : 0;

    if (!info.descriptionurl) continue;

    results.push({
      url: info.thumburl || info.url,
      source: info.descriptionurl,
      title,
      provider: "Wikimedia Commons",
      photographer: String(
        meta.Artist?.value || "Unknown"
      ).replace(/<[^>]*>/g, "").trim(),
      license,
      licenseUrl: meta.LicenseUrl?.value || "",
      score: Math.min(1, base + bonus)
    });
  }

  return results;
}

function dummySearch(
  queries: string[],
  category: string,
  products: DummyProduct[]
): Candidate[] {

  const allowed = dummyCategories[category] || [];

  return products
    .filter(product => allowed.includes(product.category))
    .map(product => ({
      product,
      score: Math.max(
        ...queries.map(query =>
          similarity(query, product.title)
        )
      )
    }))
    .filter(item => item.score >= 0.75)
    .map(({ product, score }) => {
      const url = product.images?.[0] || product.thumbnail;

      return {
        url,
        source: url,
        title: product.title,
        provider: "DummyJSON",
        photographer: "Unknown",
        license: "Unverified - review required",
        licenseUrl: "",
        score
      };
    })
    .filter(item => Boolean(item.url));
}

async function download(
  candidate: Candidate,
  id: string,
  hashes: Set<string>
) {
  const url = new URL(candidate.url);

  const allowedHosts = [
    "upload.wikimedia.org",
    "cdn.dummyjson.com",
    "i.dummyjson.com"
  ];

  if (
    url.protocol !== "https:" ||
    !allowedHosts.includes(url.hostname)
  ) {
    throw new Error("Unsupported image host");
  }

  const response = await fetch(url, {
    headers: { "User-Agent": AGENT },
    signal: AbortSignal.timeout(35000),
    redirect: "error"
  });

  if (response.status === 429) {
    throw new Error("RATE_LIMIT");
  }

  if (!response.ok) {
    throw new Error(`Download HTTP ${response.status}`);
  }

  const mime = response.headers
    .get("content-type")?.split(";")[0].trim();

  const extensions: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
  };

  const extension = extensions[mime || ""];

  if (!extension || !response.body) {
    throw new Error("Unsupported image");
  }

  const max = 8 * 1024 * 1024;

  const reader = response.body.getReader();
  const chunks: Buffer[] = [];

  let size = 0;

  while (true) {
    const { done, value } = await reader.read();

    if (done) break;

    size += value.byteLength;

    if (size > max) {
      await reader.cancel();
      throw new Error("Image too large");
    }

    chunks.push(Buffer.from(value));
  }

  const buffer = Buffer.concat(chunks);

  if (!buffer.length) {
    throw new Error("Empty image");
  }

  const hash = createHash("sha256")
    .update(buffer)
    .digest("hex");

  if (hashes.has(hash)) {
    throw new Error("Duplicate image content");
  }

  const filename = `${id}.${extension}`;

  writeFileSync(
    path.join(DIR, filename),
    buffer
  );

  hashes.add(hash);

  return {
    image: `/products/catalogue-v2/${filename}`,
    hash
  };
}

async function main() {
  const uri = process.env.MONGODB_URI;

  if (!uri) throw new Error("MONGODB_URI missing");

  mkdirSync(DIR, { recursive: true });

  const keywords = readJson(
    "src/data/image-search-keywords.json"
  ) as Record<string, string[]>;

  const dataset = readJson(
    "src/data/products.json"
  ) as { name: string }[];

  const old = readJson(
    OLD_MANIFEST
  ) as RecordItem[];

  const manifest: RecordItem[] =
    existsSync(MANIFEST)
      ? readJson(MANIFEST)
      : [];

  const used = new Set(
    [...old, ...manifest].map(item => item.source)
  );

  const hashes = new Set<string>();

  for (const item of [...old, ...manifest]) {
    const file = path.resolve(
      "../frontend/public",
      item.image.replace(/^\//, "")
    );

    if (existsSync(file)) {
      hashes.add(
        createHash("sha256")
          .update(readFileSync(file))
          .digest("hex")
      );
    }
  }

  await mongoose.connect(uri);

  const before = await Product.countDocuments();

  const protectedBefore = await Product.find({
    image: { $type: "string", $ne: "" }
  }).select("_id image").lean();

  const products = await Product.find({
    name: { $in: dataset.map(item => item.name) },
    $or: [{ image: "" }, { image: null }]
  }).lean();

  console.log(`Total products: ${before}`);
  console.log(`Protected photographs: ${protectedBefore.length}`);
  console.log(`Products requiring images: ${products.length}`);

  let dummy: DummyProduct[] = [];

  try {
    const data = await getJson(
      "https://dummyjson.com/products?limit=0"
    );

    dummy = Array.isArray(data.products)
      ? data.products : [];
  } catch {
    console.log("DummyJSON unavailable. Using Commons.");
  }

  let downloaded = 0;
  let skipped = 0;
  let unmatched = 0;
  let stopped = false;

  for (let i = 0; i < products.length; i++) {
    const product = products[i];
    const id = product._id.toString();

    const previous = manifest.find(
      item => item.productId === id
    );

    if (
      previous &&
      existsSync(
        path.join(DIR, path.basename(previous.image))
      )
    ) {
      skipped++;
      continue;
    }

    console.log(
      `[${i + 1}/${products.length}] ${product.name}`
    );

    const queries = [...new Set([
      ...(keywords[product.name] || []),
      tokens(product.name).join(" "),
      product.name
    ])].filter(Boolean).slice(0, 3);

    const candidates = dummySearch(
      queries,
      product.category,
      dummy
    );

    try {
      for (const query of queries) {
        console.log(`Searching: ${query}`);

        const results = await commonsSearch(
          query,
          product.category
        );

        candidates.push(...results);

        await pause(1500);

        if (
          results.some(result =>
            result.score >= 0.90 &&
            !used.has(result.source)
          )
        ) break;
      }

      candidates.sort((a, b) =>
        b.score - a.score ||
        Number(b.provider === "Wikimedia Commons") -
        Number(a.provider === "Wikimedia Commons")
      );

      let found = false;

      const attempted = new Set<string>();

      for (const candidate of candidates) {
        if (
          used.has(candidate.source) ||
          attempted.has(candidate.source)
        ) continue;

        attempted.add(candidate.source);

        try {
          const saved = await download(
            candidate,
            id,
            hashes
          );

          const record: RecordItem = {
            productId: id,
            productName: product.name,
            image: saved.image,
            hash: saved.hash,
            source: candidate.source,
            provider: candidate.provider,
            photographer: candidate.photographer,
            license: candidate.license,
            licenseUrl: candidate.licenseUrl,
            matchedTitle: candidate.title,
            score: candidate.score,
            approved: false
          };

          const index = manifest.findIndex(
            item => item.productId === id
          );

          if (index >= 0) {
            manifest[index] = record;
          } else {
            manifest.push(record);
          }

          used.add(candidate.source);

          writeFileSync(
            MANIFEST,
            JSON.stringify(manifest, null, 2)
          );

          downloaded++;
          found = true;

          console.log(
            `Downloaded: ${candidate.title}`
          );

          console.log(
            `Match score: ${(candidate.score * 100).toFixed(0)}%`
          );

          break;

        } catch (error) {
          if (String(error).includes("RATE_LIMIT")) {
            throw error;
          }

          console.log("Trying another candidate");
          await pause(1000);
        }
      }

      if (!found) {
        unmatched++;
        console.log("No suitable image found");
      }

    } catch (error) {
      if (String(error).includes("RATE_LIMIT")) {
        console.log("Rate limit reached. Resume later.");
        stopped = true;
        break;
      }

      unmatched++;
      console.log(`Search failed: ${String(error)}`);
    }

    await pause(1500);
  }

  const after = await Product.countDocuments();

  const protectedAfter = await Product.find({
    _id: { $in: protectedBefore.map(item => item._id) }
  }).select("_id image").lean();

  const current = new Map(
    protectedAfter.map(item => [
      item._id.toString(), item.image
    ])
  );

  const unchanged = protectedBefore.every(item =>
    current.get(item._id.toString()) === item.image
  );

  console.log("------------------------------");
  console.log("Image Downloader V2 summary");
  console.log(`New candidates: ${downloaded}`);
  console.log(`Previously downloaded: ${skipped}`);
  console.log(`Unmatched or failed: ${unmatched}`);
  console.log(`V2 manifest entries: ${manifest.length}`);
  console.log(`Stopped early: ${stopped}`);
  console.log(`Products before: ${before}`);
  console.log(`Products after: ${after}`);
  console.log(`Existing image paths unchanged: ${unchanged}`);
  console.log("No database updates performed.");
}

main()
  .catch(error => {
    console.error("Downloader failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
