import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "public", "photos");

/** Stable placeholder portraits. Gender follows the seed names. */
const photos = {
  p01: "https://randomuser.me/api/portraits/women/12.jpg",
  p02: "https://randomuser.me/api/portraits/men/32.jpg",
  p03: "https://randomuser.me/api/portraits/women/21.jpg",
  p04: "https://randomuser.me/api/portraits/men/45.jpg",
  p05: "https://randomuser.me/api/portraits/women/65.jpg",
  p06: "https://randomuser.me/api/portraits/men/22.jpg",
  p07: "https://randomuser.me/api/portraits/women/44.jpg",
  p08: "https://randomuser.me/api/portraits/men/51.jpg",
  p09: "https://randomuser.me/api/portraits/women/33.jpg",
  p10: "https://randomuser.me/api/portraits/men/11.jpg",
  p11: "https://randomuser.me/api/portraits/women/68.jpg",
  p12: "https://randomuser.me/api/portraits/men/76.jpg",
  p13: "https://randomuser.me/api/portraits/women/17.jpg",
  p14: "https://randomuser.me/api/portraits/men/41.jpg",
  p15: "https://randomuser.me/api/portraits/women/54.jpg",
  p16: "https://randomuser.me/api/portraits/men/29.jpg",
  p17: "https://randomuser.me/api/portraits/women/9.jpg",
  p18: "https://randomuser.me/api/portraits/men/60.jpg",
  p19: "https://randomuser.me/api/portraits/women/28.jpg",
  p20: "https://randomuser.me/api/portraits/men/18.jpg",
  p21: "https://randomuser.me/api/portraits/women/47.jpg",
  p22: "https://randomuser.me/api/portraits/men/36.jpg",
  p23: "https://randomuser.me/api/portraits/women/39.jpg",
  p24: "https://randomuser.me/api/portraits/men/64.jpg",
  p25: "https://randomuser.me/api/portraits/women/25.jpg",
  p26: "https://randomuser.me/api/portraits/men/55.jpg",
  p27: "https://randomuser.me/api/portraits/women/31.jpg",
  p28: "https://randomuser.me/api/portraits/men/15.jpg",
  p29: "https://randomuser.me/api/portraits/women/58.jpg",
  p30: "https://randomuser.me/api/portraits/men/71.jpg",
  p31: "https://randomuser.me/api/portraits/women/8.jpg",
  p32: "https://randomuser.me/api/portraits/men/4.jpg",
};

fs.mkdirSync(outDir, { recursive: true });

async function download(url, dest) {
  const response = await fetch(url, { redirect: "follow" });
  if (!response.ok) {
    throw new Error(`${url} returned ${response.status}`);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 500) {
    throw new Error(`${url} looked empty`);
  }
  fs.writeFileSync(dest, bytes);
}

await Promise.all(
  Object.entries(photos).map(async ([id, url]) => {
    const dest = path.join(outDir, `${id}.jpg`);
    await download(url, dest);
    console.log(id);
  }),
);
