import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "node:path";
import {
  mkdirSync,
  existsSync,
  readFileSync,
  writeFileSync
} from "node:fs";
import Product from "./models/Product";

dotenv.config();

const IMAGE_DIR = path.resolve(
  "../frontend/public/products/catalogue"
);

const MANIFEST = path.resolve(
  "src/data/image-manifest.json"
);

const USER_AGENT =
  "NexoraEducationalCatalogue/1.0 (https://github.com/devk70204-droid/ai-powered-ecommerce)";

type Candidate = {
  url: string;
  source: string;
  provider: string;
  photographer: string;
  license: string;
  licenseUrl: string;
  title: string;
};

type ImageRecord = {
  productId: string;
  productName: string;
  image: string;
  provider: string;
  source: string;
  photographer: string;
  license: string;
  licenseUrl: string;
  matchedTitle: string;
  approved: boolean;
};

type DummyProduct = {
  title: string;
  category: string;
  thumbnail: string;
  images: string[];
};

const delay = (ms: number) =>
  new Promise(resolve => setTimeout(resolve, ms));

function words(text: string): string[] {
  const ignored = new Set([
    "premium", "classic", "modern", "professional",
    "deluxe", "compact", "portable", "luxury",
    "advanced", "the", "and", "for", "with",
    "set", "pair", "everyday"
  ]);

  return text
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter(word => word.length > 2 && !ignored.has(word));
}

function similarity(a: string, b: string): number {
  const first = new Set(words(a));
  const second = new Set(words(b));

  if (!first.size || !second.size) return 0;

  const common = [...first].filter(
    word => second.has(word)
  ).length;

  return (2 * common) / (first.size + second.size);
}

function stripHtml(value: string): string {
  return value.replace(/<[^>]*>/g, "").trim();
}

async function getJson(url: string) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/json"
    },
    signal: AbortSignal.timeout(30000)
  });

  if (response.status === 429) {
    throw new Error("Provider rate limit reached");
  }

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  return response.json();
}

async function loadDummyProducts(): Promise<DummyProduct[]> {
  try {
    const data = await getJson(
      "https://dummyjson.com/products?limit=0"
    );

    return Array.isArray(data.products)
      ? data.products
      : [];

  } catch (error) {
    console.log("DummyJSON unavailable:", error);
    return [];
  }
}

function findDummyImage(
  name: string,
  products: DummyProduct[],
  used: Set<string>
): Candidate | null {

  const matches = products
    .map(product => ({
      product,
      score: similarity(name, product.title)
    }))
    .sort((a, b) => b.score - a.score);

  for (const match of matches) {
    if (match.score < 0.60) break;

    const url =
      match.product.images?.[0] ||
      match.product.thumbnail;

    if (!url || used.has(url)) continue;

    return {
      url,
      source: url,
      provider: "DummyJSON",
      photographer: "Unknown",
      license: "Unverified - review required",
      licenseUrl: "",
      title: match.product.title
    };
  }

  return null;
}

type CommonsInfo = {
  url: string;
  thumburl?: string;
  descriptionurl: string;
  mime: string;
  extmetadata?: Record<string, { value: string }>;
};

type CommonsPage = {
  title: string;
  imageinfo?: CommonsInfo[];
};

async function findCommonsImage(
  name: string,
  used: Set<string>
): Promise<Candidate | null> {

  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: `${words(name).join(" ")} filetype:bitmap`,
    gsrnamespace: "6",
    gsrlimit: "10",
    prop: "imageinfo",
    iiprop: "url|mime|extmetadata",
    iiurlwidth: "700",
    format: "json",
    formatversion: "2"
  });

  const data = await getJson(
    `https://commons.wikimedia.org/w/api.php?${params}`
  );

  const pages: CommonsPage[] =
    data.query?.pages || [];

  const ranked = pages
    .map(page => ({
      page,
      score: similarity(
        name,
        page.title
          .replace(/^File:/i, "")
          .replace(/\.[^.]+$/, "")
      )
    }))
    .sort((a, b) => b.score - a.score);

  for (const result of ranked) {
    if (result.score < 0.30) continue;

    const info = result.page.imageinfo?.[0];

    if (!info) continue;

    if (!["image/jpeg", "image/png", "image/webp"]
      .includes(info.mime)) continue;

    const metadata = info.extmetadata || {};

    const license = stripHtml(
      metadata.LicenseShortName?.value || ""
    );

    const allowedLicense =
      /^(CC BY(?:-SA)? [1-4]\.0|CC0(?: 1\.0)?|Public domain)$/i
        .test(license);

    if (!allowedLicense) continue;

    const source = info.descriptionurl;

    if (!source || used.has(source)) continue;

    return {
      url: info.thumburl || info.url,
      source,
      provider: "Wikimedia Commons",
      photographer: stripHtml(
        metadata.Artist?.value || "Unknown"
      ),
      license,
      licenseUrl:
        metadata.LicenseUrl?.value || "",
      title: result.page.title
    };
  }

  return null;
}

async function downloadImage(
  url: string,
  id: string
): Promise<string> {

  if (!url.startsWith("https://")) {
    throw new Error("Invalid image URL");
  }

  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(45000)
  });

  if (!response.ok) {
    throw new Error(`Image HTTP ${response.status}`);
  }

  const mime = response.headers
    .get("content-type")
    ?.split(";")[0]
    .trim();

  const extensions: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
  };

  const extension = extensions[mime || ""];

  if (!extension) {
    throw new Error(`Unsupported image type: ${mime}`);
  }

  const maxSize = 8 * 1024 * 1024;

  if (Number(response.headers.get("content-length") || 0) > maxSize) {
    throw new Error("Image exceeds size limit");
  }

  if (!response.body) {
    throw new Error("Empty image response");
  }

  const reader = response.body.getReader();
  const chunks: Buffer[] = [];
  let size = 0;

  while (true) {
    const { done, value } = await reader.read();

    if (done) break;

    size += value.byteLength;

    if (size > maxSize) {
      await reader.cancel();
      throw new Error("Image exceeds size limit");
    }

    chunks.push(Buffer.from(value));
  }

  if (size === 0) throw new Error("Empty image");

  const filename = `${id}.${extension}`;

  writeFileSync(
    path.join(IMAGE_DIR, filename),
    Buffer.concat(chunks)
  );

  return `/products/catalogue/${filename}`;
}

async function main() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI missing");
  }

  mkdirSync(IMAGE_DIR, { recursive: true });

  const dataset = JSON.parse(
    readFileSync("src/data/products.json", "utf8")
      .replace(/^\uFEFF/, "")
  ) as { name: string }[];

  const manifest: ImageRecord[] =
    existsSync(MANIFEST)
      ? JSON.parse(
          readFileSync(MANIFEST, "utf8")
            .replace(/^\uFEFF/, "")
        )
      : [];

  const used = new Set(
    manifest.map(item => item.source)
  );

  await mongoose.connect(uri);

  console.log("MongoDB connected successfully");

  const before = await Product.countDocuments();

  const products = await Product.find({
    name: {
      $in: dataset.map(item => item.name)
    },
    $or: [
      { image: "" },
      { image: null }
    ]
  }).lean();

  console.log(`Total database products: ${before}`);
  console.log(`Products requiring images: ${products.length}`);

  const dummyProducts = await loadDummyProducts();

  console.log(
    `DummyJSON catalogue loaded: ${dummyProducts.length}`
  );

  let downloaded = 0;
  let skipped = 0;
  let unmatched = 0;

  for (let index = 0; index < products.length; index++) {
    const product = products[index];
    const id = product._id.toString();

    const previous = manifest.find(
      item => item.productId === id
    );

    if (
      previous &&
      existsSync(
        path.join(
          IMAGE_DIR,
          path.basename(previous.image)
        )
      )
    ) {
      skipped++;
      console.log(`Skipped existing: ${product.name}`);
      continue;
    }

    console.log(
      `[${index + 1}/${products.length}] ${product.name}`
    );

    try {
      let candidate = findDummyImage(
        product.name,
        dummyProducts,
        used
      );

      if (!candidate) {
        candidate = await findCommonsImage(
          product.name,
          used
        );
      }

      if (!candidate) {
        unmatched++;
        console.log("No suitable candidate found");
        await delay(1500);
        continue;
      }

      const image = await downloadImage(
        candidate.url,
        id
      );

      const record: ImageRecord = {
        productId: id,
        productName: product.name,
        image,
        provider: candidate.provider,
        source: candidate.source,
        photographer: candidate.photographer,
        license: candidate.license,
        licenseUrl: candidate.licenseUrl,
        matchedTitle: candidate.title,
        approved: false
      };

      const existingIndex = manifest.findIndex(
        item => item.productId === id
      );

      if (existingIndex >= 0) {
        manifest[existingIndex] = record;
      } else {
        manifest.push(record);
      }

      used.add(candidate.source);

      writeFileSync(
        MANIFEST,
        JSON.stringify(manifest, null, 2)
      );

      downloaded++;

      console.log(
        `Downloaded from ${candidate.provider}`
      );

    } catch (error) {
      const message = String(error);

      console.log(`Image unavailable: ${message}`);

      if (message.includes("rate limit")) {
        console.log("Resume the script later.");
        break;
      }
    }

    await delay(1500);
  }

  const after = await Product.countDocuments();

  console.log("-----------------------------");
  console.log("Image download completed");
  console.log(`New images: ${downloaded}`);
  console.log(`Skipped existing: ${skipped}`);
  console.log(`Unmatched products: ${unmatched}`);
  console.log(`Manifest entries: ${manifest.length}`);
  console.log(`Products before: ${before}`);
  console.log(`Products after: ${after}`);
  console.log("Database product records were not modified.");
}

main()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
