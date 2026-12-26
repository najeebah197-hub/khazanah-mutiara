// Ambil tangkapan skrin untuk permainan dalam Google Sheet yang belum ada sebarang gambar preview,
// dan simpan senarai permainan (data/senarai.json) supaya laman terus terisi untuk pelawat kali pertama.
// Hasil: assets/preview/<id>.jpg (id datang daripada Apps Script).
const fs = require("fs"), path = require("path");
const AKAR = path.join(__dirname, "../.."), DIR = path.join(AKAR, "assets/preview");
const SEMULA = process.env.SEMULA === "true", HAD = 10;

async function senarai() {
  const api = (fs.readFileSync(path.join(AKAR, "js/config.js"), "utf8").match(/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/) || [])[0];
  if (!api) throw new Error("URL Apps Script tiada dalam js/config.js");
  const r = await (await fetch(api, { signal: AbortSignal.timeout(60000) })).json();
  if (!r.ok) throw new Error("Apps Script: " + r.message);
  const simpan = r.games.map(({ nota, ...g }) => g);
  if (simpan.length) { fs.mkdirSync(path.join(AKAR, "data"), { recursive: true }); fs.writeFileSync(path.join(AKAR, "data/senarai.json"), JSON.stringify(simpan, null, 1) + "\n"); }
  return r.games.filter(g => /^[a-f0-9]{12}$/.test(g.id) && /^https:\/\//.test(g.url) && !g.image && !(g.blocked && g.shot)
    && (SEMULA || !fs.existsSync(path.join(DIR, g.id + ".jpg")))).slice(0, HAD);
}

(async () => {
  const kerja = await senarai();
  console.log(kerja.length + " permainan perlu gambar");
  if (process.argv[2] === "semak") return fs.appendFileSync(process.env.GITHUB_OUTPUT, "jumlah=" + kerja.length + "\n");
  if (!kerja.length) return;
  fs.mkdirSync(DIR, { recursive: true });
  const { chromium } = require("playwright-core");
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, proxy: { server: process.env.HTTPS_PROXY } } : { channel: "chrome" });
  for (const g of kerja) {
    const c = await b.newContext({ viewport: { width: 1280, height: 800 }, locale: "ms-MY", ignoreHTTPSErrors: !!process.env.CHROME });
    try {
      const p = await c.newPage(), r = await p.goto(g.url, { waitUntil: "domcontentloaded", timeout: 45000 });
      if (!r || !r.ok()) throw new Error("kod " + (r && r.status()));
      let gambar;
      // Permainan Canva dimuat berperingkat; cuba semula selagi skrin masih kosong.
      for (let i = 0; i < 3; i++) {
        await p.waitForTimeout(10000);
        gambar = await p.screenshot({ type: "jpeg", quality: 85 });
        if (gambar.length > 15000) break;
      }
      if (gambar.length <= 15000) throw new Error("skrin kosong");
      fs.writeFileSync(path.join(DIR, g.id + ".jpg"), gambar);
      console.log("OK    " + g.name + " (" + Math.round(gambar.length / 1024) + " KB)");
    } catch (e) { console.log("GAGAL " + g.name + ": " + e.message.split("\n")[0]); }
    await c.close();
  }
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
