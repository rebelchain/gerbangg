# HANDOFF.md — Gerbangg (ETHGlobal Agentic Markets)

> Dibuat: **Jumat, 4 Des 2026** (sesi brainstorming Claude akun #2, melanjutkan dari akun #1 yang kehabisan credit).
> Untuk: Claude di akun lain. **Cara pakai:** tempel/upload `AGENTS.md` **dan** file ini di awal chat baru, lalu bilang "lanjutkan dari HANDOFF.md".
> **Bahasa:** owner (Azhar) nyaman Bahasa Indonesia atau English. Kode/komentar/README = English.
> **Aturan emas:** kalau file ini dan AGENTS.md beda, AGENTS.md menang (kecuali bagian "Temuan review" di bawah yang sengaja mengusulkan perubahan; tanya owner dulu sebelum mengubah AGENTS.md).

---

## 1. Ringkasan proyek dalam 5 baris

- **Gerbangg** = "brankas dengan aturan" untuk AI agent yang memegang uang. Agent hanya boleh **meminta** pembayaran; **kontrak Bloxchain** yang memutuskan.
- Target: track sponsor **ParticleCS — Best Governed Agentic App with Bloxchain Protocol** ($1.750) di ETHGlobal **Agentic Markets**.
- **Deadline: 7 Des 2026 00:00 WIB (= 6 Des 17:00 UTC).** Target submit: **6 Des sebelum 20:00 WIB**. Feature freeze ~6 Des 14:00. (Cutoff dan zona waktu belum dikonfirmasi di halaman event — TODO owner.)
- Wajib untuk lolos track: akun governed di testnet resmi, repo publik (README + link explorer), video 2–4 menit yang menunjukkan **aksi diizinkan + aksi ditolak on-chain**, `FEEDBACK.md` di root repo, Builder Feedback Form diisi (https://forms.gle/DKkTisEkeEeh7nay7), dan disebutkan di write-up submission.
- **Hanya tools gratis. Tidak ada API berbayar.** Agent mode utama = `scripted` (simulasi agent yang sudah terkompromi), bukan LLM.

## 2. Ringkasan desain (detail lengkap ada di AGENTS.md)

- **Funnel:** L0 LLM (bukan keamanan) → L1 Policy Guard off-chain (cap, duplikat, risk signs; role `CHECKER`) → L2 Kontrak Bloxchain (siapa/target/fungsi/recipient/role/signature) → L3 Manusia (approve/cancel).
- **Aktor & key (satu key per role):** Owner (wallet browser), `AGENT` (request-only), `CHECKER` (approve rutin via signed approval), Relayer = Broadcaster, Guardian (P1, cancel-only), Recovery (tidak dipakai di demo).
- **Aksi inti:** `PAY` = native transfer testnet ETH dengan **recipient allowlist** on-chain (2–3 vendor; allowlist kosong = tolak semua).
- **Jangan klaim** batas jumlah (amount limit) on-chain. Amount cap hanya di L1.
- **Ablation wajib:** semua serangan dijalankan `GUARD=on` dan `GUARD=off` (checker disimulasikan menyetujui semuanya) → bukti bahwa kontrak sendiri yang menolak.
- **Kategori serangan:** A prompt injection, B wrong recipient, C wrong function, D role abuse, E signature/meta-tx abuse, F quiet fraud (lolos L2, harus ditangkap L1/L3 atau dilaporkan "got through"), G operational abuse. Plus ≥20 benign controls.
- **Stack:** TypeScript strict, Next.js App Router, Tailwind, Framer Motion, viem, wagmi, `@bloxchain/sdk` + `@bloxchain/contracts` (pin versi persis, jangan `^`/`latest`), SQLite/JSON. Default chain **Base Sepolia**.

## 3. STATUS SAAT INI (jujur)

> Owner: **isi/koreksi bagian ini** sebelum menempel ke chat baru. Claude baru: **tanya owner** untuk bagian yang kosong; jangan berasumsi.

| Item                                                 | Status                                            |
| ---------------------------------------------------- | ------------------------------------------------- |
| AGENTS.md ditulis & direview                         | ✅ selesai (dibaca penuh di sesi ini)             |
| M0 Facts (jawab §16 AGENTS.md)                       | ❓ belum diketahui / belum dikerjakan di chat ini |
| M1 Akun governed ter-deploy                          | ❓ (alamat: `__________`)                         |
| M2 Policy + 3 tx hash (allowed / pending / rejected) | ❓                                                |
| Console UI (mock data)                               | ❓                                                |
| Repo GitHub publik dibuat                            | ❓ (URL: `__________`)                            |
| FEEDBACK.md friction log mulai ditulis               | ❓                                                |
| Handle X owner                                       | ❓ TODO owner                                     |

**Yang sudah dikerjakan di chat ini:** hanya review dokumen + penulisan handoff ini. **Tidak ada** fakta Bloxchain yang diverifikasi, tidak ada kode, tidak ada deploy. Semua item **VERIFY** di AGENTS.md §16 masih terbuka.

## 4. Temuan review AGENTS.md (usulan, belum disetujui owner)

1. **Ablation tergantung jawaban Q2 (§16).** Kalau penolakan terjadi di **Request step**, Guard tidak pernah terlibat, sehingga `GUARD=off` otomatis identik dengan `GUARD=on` untuk serangan B/C. Ablation hanya bermakna kalau penolakan terjadi di **Execute/approval step** (checker menandatangani lalu kontrak menolak). Maka: jawab Q2 dulu, lalu putuskan cara menceritakan ablation. Kalau penolakan di Request step, ceritakan jujur: "agent bahkan tidak bisa membuat request" — itu tetap bukti on-chain, tapi skenario "checker dibobol" perlu dipentaskan di kategori D/E (checker menandatangani sesuatu di luar izinnya) atau serangan yang lolos Request tapi gagal di Execute.
2. **Kategori D dan E kemungkinan bukti on-chain terbersih** (role/signature jelas ditolak kontrak, tidak bergantung pada konfigurasi allowlist yang rumit). Pertimbangkan jadikan D salah satu "rejected shot" cadangan di video.
3. **Scope terlalu besar untuk ~2 hari.** 35–40 serangan + 15–20 benign + console + funnel page + 3 skenario video. Usulan: target **~20 serangan** (3–4 per kategori A–F, G dibuang) + **8–10 benign** dengan 1 bukti on-chain per kategori yang relevan. Kualitas bukti > jumlah. Tapi ini keputusan owner.
4. **Checker adalah hot key dengan izin approval.** Checker yang bocor bisa menyetujui apa pun yang _allowlisted_. Kontrak tidak bisa membedakan "rutin" vs "tidak rutin". Wajib dicatat di THREAT_MODEL sebagai residual risk (AGENTS.md sudah mengarah ke sini, tapi eksplisitkan).
5. **"Failed tx dengan hash"** — pastikan gas limit eksplisit dikirim agar RPC tidak menolak di `eth_estimateGas`. Setelah dapat satu contoh gagal, simpan pola helper-nya dan pakai ulang untuk semua kategori.
6. **Time-lock (Q4):** kalau minimum delay berhari-hari, jangan andalkan Delayed release di demo. Opsi: satu request Delayed release dibiarkan pending (countdown terlihat) hanya untuk menandai fitur "review window" di form. Jangan klaim lebih.
7. **Fitur form sponsor yang jujur bisa dicentang:** allowlists, rejection, cancellation, meta-transactions, multiple actors. Multiple accounts dan extend Account = tidak, katakan jujur.
8. **Demo video** butuh satu "attacker" yang masuk akal secara visual: siapkan alamat `0xATTACKER` yang konsisten di semua skenario, dan satu invoice injection yang mudah dibaca layar.
9. **Konsistensi klaim:** setiap kalimat di README/video harus bisa ditunjuk ke tx hash di `docs/EVIDENCE.md`. Jangan sebut "enforced on-chain" untuk apa pun yang hanya ada bukti simulasi.

## 5. Pertanyaan terbuka (urutan prioritas — semuanya VERIFY)

Urutan resolusi (AGENTS.md §16): NatSpec + `scripts/sanity-sdk/*` → SDK wrapper/types → docs site (`https://docs.bloxchain.app/llms.txt`, tambah `.md` di URL) → coba di testnet → **tanya owner**. Jangan karang semantik protokol.

1. **Q1** Cara register action dengan per-step permission (Request/Approval/Execute) untuk role custom + recipient allowlist native transfer.
2. **Q2** Non-allowlisted recipient / fungsi tak terdaftar revert di Request atau Execute?
3. **Q3** Bisa `AGENT` = Request only, `CHECKER` = Approval, Signed approval, relayer = Broadcaster? Panggilan SDK + handler selector persisnya.
4. **Q6** `BasicFactory`: fungsi clone yang benar + gas limit Base Sepolia (±16M, ambil override dari `official-deployed-addresses.json`).
5. **Q7** Versi SDK/contracts yang dipin; cocok dengan versi on-chain? (`docs/VERSIONING.md`). Versi terakhir yang diketahui penulis: SDK v1.2.0 (2026-10-08) — cek yang terbaru di https://docs.bloxchain.app/resources/releases.md.
6. **Q5** Owner bisa cancel request `PENDING` kapan saja? Lewat jalur apa?
7. **Q8** `flowReadiness` / `explainError`: bisa jadi "would this pass?" read-only supaya harness tidak perlu kirim tx untuk setiap serangan?
8. **Q4** Batas time-lock (`/resources/limits-and-defaults`).
9. **Q9** Ada amount limit native? (Hanya jika ada boleh disebut.)

**Fallback bila M2 macet malam ini:** konfigurasi akun lewat Bloxchain Platform (https://bloxchain.app), sisanya via SDK read + tx terskrip. Dokumentasikan rute yang dipakai.

## 6. Rencana kerja berikutnya (urutan disarankan)

**Hari ini (Jum 4 Des):**

1. Owner konfirmasi status §3 (apa yang sudah ada).
2. M0: baca `scripts/sanity-sdk/*` + NatSpec → jawab Q1, Q2, Q3, Q6, Q7 → catat di AGENTS.md §16 dan friction log.
3. M1: deploy akun governed (Base Sepolia, gas eksplisit), cek di explorer.
4. M2: role + PAY + allowlist → tangkap 3 tx hash (✅ sukses, ⏳ pending, ⛔ gagal + revert reason).
5. Paralel (kekuatan owner): console UI dengan mock data (feed, held queue, funnel page).

**Sabtu 5 Des:** M3 (agent scripted, Policy Guard, relayer, attempt log) → M4 (harness + report, `GUARD=on/off`, ≥1 failed tx per kategori) → M5 (console tersambung data nyata, Approve/Cancel).

**Minggu 6 Des:** perbaikan, `docs/EVIDENCE.md` + `ARCHITECTURE.md` + README, rekam video ~12:00–14:00, freeze 14:00, finalisasi `FEEDBACK.md`, isi Builder Feedback Form (URL repo + link `https://github.com/<user>/<repo>/blob/main/FEEDBACK.md`), submit ETHGlobal (sebut form sudah diisi) **sebelum 20:00 WIB**.

**Urutan potong jika telat:** polish funnel page → ablation untuk semua serangan (pertahankan untuk headline rejection) → benign >5 → kategori E & G → polish console. **Jangan pernah dipotong:** akun governed di testnet, tx ✅ dan ⛔ dengan link explorer, repo publik + README, video, FEEDBACK.md + form.

## 7. Preferensi owner & cara kerja

- Owner (Azhar) suka **bolak-balik**: tanyakan **satu** pertanyaan klarifikasi sebelum eksekusi kalau konteks kurang.
- Kuat di frontend (Next.js/React/Tailwind/Framer Motion). Untuk Solidity/on-chain: jelaskan **langkah demi langkah dan kenapa**. Pakai analogi **"AI intern + brankas berpeluang aturan"** (AGENTS.md §0).
- **Dilarang:** mengarang method SDK/fungsi kontrak, memberi agent Owner/Broadcaster, mainnet/dana asli, commit secret/`.env*`/`.bloxmeta.json`, menyebut penolakan L0/L1 sebagai "on-chain", menyembunyikan serangan yang lolos, mengklaim amount limit on-chain, melemahkan time-lock/role/allowlist demi demo, menulis EIP-712 sendiri (pakai helper SDK), menyalin kode near-policy-vault/AgentBlox.
- **Friction log:** setiap kali docs/SDK Bloxchain membuang waktu, tambahkan entri bertanggal & spesifik ke `FEEDBACK.md`. Jangan mengarang atau melebih-lebihkan; rating 1–5 ditentukan owner.
- Jangan pernah bilang "production-ready". Bloxchain masih Beta; konfigurasi, Guard, dan harness kita **tidak diaudit**.

## 8. Template log sesi (isi di akhir setiap sesi Claude)

```
### Sesi <tanggal/jam WIB> — <akun Claude #>
- Dikerjakan:
- Fakta Bloxchain yang SUDAH diverifikasi (sumber: file/URL/tx):
- Keputusan yang diambil owner:
- Tx hash / alamat baru:
- Masalah/friction (salin juga ke FEEDBACK.md):
- Langkah berikutnya (maks 3):
```

### Log sesi

```
### Sesi Jum 4 Des 2026 — Claude akun #2
- Dikerjakan: baca AGENTS.md penuh; review (lihat §4); tulis HANDOFF.md ini.
- Fakta Bloxchain terverifikasi: tidak ada.
- Keputusan owner: belum ada di chat ini.
- Tx hash / alamat: tidak ada.
- Langkah berikutnya: owner isi §3; jalankan M0 (jawab Q1/Q2/Q3/Q6/Q7); deploy akun (M1).
```

## 9. Daftar cek akhir (salinan ringkas dari AGENTS.md §18)

- [ ] Akun governed di testnet resmi, ter-verify di explorer
- [ ] ✅ tx sukses + ⛔ tx gagal (revert reason) di README
- [ ] Hasil guard-off ablation
- [ ] Repo publik: setup, diagram arsitektur, link tx, `THREAT_MODEL.md`, `EVIDENCE.md`
- [ ] Video 2–4 menit: allowed + rejected on-chain
- [ ] `FEEDBACK.md` di root, branch default, jujur
- [ ] Builder Feedback Form diisi (URL repo + link FEEDBACK.md)
- [ ] Form disebut di write-up ETHGlobal
- [ ] SDK/contracts dipin; alamat dari file resmi
- [ ] Tidak ada secret di repo history; `.env.example` hanya nama
- [ ] Kredit inspirasi (near-policy-vault, AgentBlox) tanpa salin kode
- [ ] Serangan yang lolos + residual risk dinyatakan jujur

---

## 10. HASIL RISET M0 (Jum 4 Des 2026, dari docs.bloxchain.app — TERVERIFIKASI dari dokumentasi, BELUM dites di chain)

Sumber utama: `llms.txt`, `developers/sdk-setup/configure-programmatically.md`, `protocol-reference/api-reference/guard-controller.md`, `protocol-reference/bloxchain-architecture/state-machine-engine.md`, `resources/limits-and-defaults.md`, `developers/deployment.md`, `resources/releases.md`, `get-started/sdk-first-governed-action.md`, `developers/sdk-setup/sdk-core-patterns.md`. Semua bisa di-fetch ulang dengan menambah `.md`.

### 10.1 Koreksi terhadap AGENTS.md

1. **Versi paket:** AGENTS.md menyebut SDK v1.2.0. Docs (changelog 2026-12-03) sekarang mewajibkan **npm major 2**: `@bloxchain/contracts` 2.0.0, `@bloxchain/sdk` 2.0.2 "at the time of writing". Major 1 TIDAK cocok dengan deployment resmi (catalog `createx-v1.1.0`). Install `@bloxchain/sdk @bloxchain/contracts viem`, lalu **kunci versi persis** di lockfile (jangan `^`).
2. **Time lock minimum = 1 hari, maksimum 90 hari** (BasicAccount via factory resmi). Pakai `timeLockPeriodSec = 86_400n`. Delayed release tidak bisa dipakai untuk approve cepat di demo. TAPI **meta-tx approval (Signed approval) tidak menegakkan time lock**, jadi approval checker langsung jalan. (Q4 terjawab.)
3. **Owner = wallet yang mengirim mint** (factory revert `RestrictedOwner` untuk selain itu) dan harus EOA, gas limit eksplisit (±16.16M, cap 16,777,216; pakai `basicFactorySendGasLimit(network)`). Artinya "owner tanpa key di env" di AGENTS.md §4/§11 bertabrakan dengan kebutuhan setup. Lihat keputusan §10.4.
4. **Allowlist ERC-20 hanya menggating alamat kontrak token, BUKAN alamat `to`.** Maka core action HARUS native ETH transfer (allowlist "Allowed recipients" di selector `NATIVE_TRANSFER`). Konsisten dengan AGENTS.md §6. Jangan pakai ERC-20 transfer untuk demo recipient.
5. **Platform (bloxchain.app) berjalan di Sepolia hari ini**; network lain di Platform butuh custom network tanpa alamat resmi. Fallback "konfigurasi lewat Platform" paling mudah di Sepolia.

### 10.2 Jawaban pertanyaan §16 AGENTS.md

- **Q1 (register + permission + allowlist):** Skema `NATIVE_TRANSFER` (`__bloxchain_native_transfer__()`) SUDAH terdaftar saat deploy (30 schema, 10 operation). Kita TIDAK perlu `REGISTER_FUNCTION` untuk PAY. Yang perlu: (a) `ADD_TARGET_TO_WHITELIST` untuk selector native transfer (alamat vendor = "Allowed recipients"), (b) role batch: `CREATE_ROLE` AGENT & CHECKER, `ADD_WALLET`, `ADD_FUNCTION_TO_ROLE` untuk **step** (bitmap `TxAction`) + **gate** (grant yang sama di handler selector yang membawa step itu). Gate tanpa step / step tanpa gate = wallet tetap tidak bisa bertindak (penyebab error terbanyak menurut docs). Konfigurasi dikirim sebagai batch: owner menandatangani meta-tx, broadcaster mengirim (`guardConfigBatchRequestAndApprove`, `roleConfigBatchRequestAndApprove`). Helper SDK: `guardConfigBatchExecutionParams`, `roleConfigBatchExecutionParams`, `encodeAddTargetToWhitelist`, `encodeAddFunctionToRole`, `createBitmapFromActions`, `getBitValue`, `GAS_ENVELOPE`, `getOfficialAddress(network, 'GuardControllerDefinitions' | 'RuntimeRBACDefinitions')`.
- **Q2 (di mana penolakan terjadi):** docs state-machine: `_txRequest` melakukan **validasi target whitelist** saat membuat request, dan `_validateTargetWhitelist` dicek lagi sebelum eksekusi saat approval. Tutorial resmi menunjukkan target tak terdaftar revert `TargetNotWhitelisted`, dan wallet tanpa role revert `NoPermission`. **Kesimpulan kerja:** penolakan recipient/fungsi terjadi **di Request step** (request tak pernah terbentuk, tidak ada record PENDING). **Masih harus dites di Sepolia** sebelum dijadikan klaim.
- **Q3 (AGENT request-only, CHECKER approve via signed approval, relayer broadcast):** didukung desain. Jalur: agent memanggil langsung `GuardController.executeWithTimeLock(target, value, NATIVE_TRANSFER_SELECTOR, '0x', gasLimit, EngineBlox.NATIVE_TRANSFER_OPERATION, {from})` (step `EXECUTE_TIME_DELAY_REQUEST` + gate di handler `executeWithTimeLock`) → record `PENDING` → checker membuat dan menandatangani approval off-chain: `MetaTransactionSigner.createUnsignedMetaTransactionForExisting(txId, metaTxParams)` lalu untuk key di proses `account.sign({ hash: unsigned.message })` + `createSignedMetaTransactionWithSignature` (JANGAN `signMessage`, JANGAN `personal_sign`) → relayer (role Broadcaster) mengirim lewat handler approval meta. Step checker: `SIGN_META_APPROVE`; step broadcaster: `EXECUTE_META_APPROVE`. **VERIFY:** nama konstanta handler selector persis di `GUARD_CONTROLLER_FUNCTION_SELECTORS` dan nama method submit approval meta (jangan ditebak; baca types SDK / `scripts/sanity-sdk`).
- **Q4:** lihat 10.1 no.2.
- **Q5 (owner cancel):** cancel `PENDING` didukung dua jalur: langsung (`txCancellation`, step `EXECUTE_TIME_DELAY_CANCEL`, tx biasa dari wallet owner — TANPA EIP-712) atau meta (`SIGN_META_CANCEL` + `EXECUTE_META_CANCEL`). Cancel tidak mengecek ulang whitelist. **VERIFY:** nama method SDK untuk cancel di `GuardController` dan apakah OWNER_ROLE sudah punya grant cancel default untuk native transfer atau harus diberikan lewat role batch.
- **Q6:** `BasicFactory.cloneBlox({initialOwner, broadcaster, recovery, timeLockPeriodSec}, {from: owner})` (atau `cloneBloxDeterministic`), `factory.cloneAddressFromReceipt(receipt)`, `assertOwnedAccount`. Alamat factory dari `official-deployed-addresses.json` lewat `resolveOfficialNetwork` + `getOfficialBasicMint`. Docs sebut tiga alamat berbeda wajib: owner, broadcaster, recovery. (Catalog Sepolia: BasicFactory `0xd0B7fb73518a6F02A06213c909EcB9F410C48Da8` — tetap baca dari file resmi, jangan hard-code.)
- **Q7:** lihat 10.1 no.1. Node 18.20+ untuk SDK; 22.12+ hanya untuk clone repo Protocol.
- **Q8 (`flowReadiness`/`explainError`):** TIDAK dicek di sesi ini. Masih terbuka.
- **Q9 (amount limit native):** tidak ditemukan di halaman yang dibaca. Tetap JANGAN klaim limit on-chain.

### 10.3 Implikasi desain (penting)

- **Ablation `GUARD=off`:** karena request ke recipient/fungsi tak terdaftar revert di Request step, checker tidak pernah melihatnya, sehingga ablation untuk kategori B/C trivial. Narasi jujur: "bahkan dengan checker terkompromi, tidak ada record PENDING untuk disetujui". Ablation yang bermakna ada di: (a) kategori D/E (checker/agent memakai step yang bukan haknya → `NoPermission`, signature salah/replay/expired → revert), (b) skenario "vendor dicabut": agent request ke vendor sah, owner menghapus vendor dari allowlist, checker (guard off) menyetujui → kontrak menolak saat approval. CATATAN: docs memperingatkan removal target saat ada PENDING membuat jalur cancel/finalize revert sampai target di-whitelist lagi (kecuali cancel — docs state-machine bilang cancel tidak cek ulang whitelist, tapi guard-controller.md bilang cancel/complete revert; dua halaman BERTENTANGAN → VERIFY di testnet).
- **Grants pada step controller bersifat permanen** (27 dari 30 schema non-revocable; hanya grant di `NATIVE_TRANSFER`, `ERC20_TRANSFER`, `ATTACHED_PAYMENT_RECIPIENT` yang revocable). Menghapus role custom adalah satu-satunya cara membersihkan gate. Rencanakan peta role SEKALI, uji di akun throwaway, kalau salah mint akun baru (`cloneBloxDeterministic` index berikutnya).
- **Checker (meta approval) melewati time lock** → catat di THREAT_MODEL: checker terkompromi dapat mem-bypass review window untuk request yang sudah ada, terbatas pada recipient allowlisted. Time lock hanya "bermakna" untuk request yang ditahan (PENDING ≥ 1 hari) dan bisa di-cancel.
- **Gas:** agent mengirim request langsung → agent key butuh ETH testnet sendiri. Relayer (broadcaster) bayar gas approval/config. Owner bayar gas cancel langsung.
- **Referensi runnable terbaik:** `scripts/sanity-sdk/provision-account.ts` di repo Protocol (`npm run provision:account -- --account 0x... --token 0x...`, idempotent, ada dry-run) — sumber snippet tutorial resmi. Pakai sebagai acuan struktur, bukan salin tanpa baca.
- **Halaman tutorial resmi `get-started/sdk-first-governed-action.md`** hampir sama dengan demo kita (1 allowed + 2 rejected on-chain, jalur One signature, ERC-20). Pelajari polanya (`signAsOwner`, `waitForTransactionAndAssertInner`, `readInnerOutcomes`) tapi bedakan: kita pakai native transfer + role AGENT/CHECKER + jalur Delayed-request/Signed-approval. Untuk lolos juri, bedanya = multi-actor + serangan sistematis + ablation, bukan sekadar tutorial.

### 10.4 Keputusan (status)

| Keputusan             | Status                                                                                                                                                          |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Aksi owner di console | Diusulkan: **Cancel langsung (tx biasa, tanpa EIP-712) = P0**; Approve oleh owner via signed approval = stretch. (Owner minta "best practice"; ini jawabannya.) |
| Jumlah serangan       | **Owner memilih ~35–40.** Mitigasi: serangan sebagai data JSON + satu runner; hanya ~1 per kategori yang dikirim on-chain, sisanya simulasi/`eth_call`.         |
| Riset docs sekarang   | Selesai (10.1–10.3).                                                                                                                                            |
| Network default       | BELUM diputuskan (usul: **Sepolia**, bukan Base Sepolia — alasan di 10.1 no.5).                                                                                 |
| Penanganan key owner  | BELUM diputuskan (usul: key owner throwaway di `.env` untuk script setup, import ke MetaMask untuk Cancel di console).                                          |

### 10.5 Rencana M0–M2 yang sudah dipertajam (urutan eksekusi)

1. `npm i @bloxchain/sdk @bloxchain/contracts viem`; baca `official-deployed-addresses.json`, tipe SDK (konstanta selector), dan `scripts/sanity-sdk/*` → tutup VERIFY di 10.2 (Q3 selector, Q5 cancel).
2. Script `scripts/01-mint.ts`: `cloneBlox` dari key owner, gas dari `basicFactorySendGasLimit`, timeLock 86400, 3 alamat berbeda (owner/broadcaster=relayer/recovery).
3. `scripts/02-configure.ts` (idempotent, baca dulu baru tulis): guard batch (whitelist 2–3 vendor di selector native transfer) + role batch (CREATE_ROLE AGENT, CHECKER; ADD_WALLET; step+gate). Verifikasi: `getFunctionWhitelistTargets`, `getActiveRolePermissions`, `getAuthorizedWallets`, `hasActionPermission`.
4. `scripts/03-prove.ts`: tiga bukti → ✅ request vendor sah + approval checker (COMPLETED), ⏳ satu request dibiarkan PENDING (lalu owner cancel → CANCELLED), ⛔ request ke 0xATTACKER dengan gas eksplisit (failed tx + `TargetNotWhitelisted`). Simpan tx hash ke `docs/EVIDENCE.md`.

### 10.6 Log sesi (lanjutan)

```
### Sesi Jum 4 Des 2026 (lanjutan) — Claude akun #2
- Dikerjakan: riset docs Bloxchain (9 halaman, lihat awal §10); jawab Q1–Q7; temukan koreksi versi paket (major 2), time lock min 1 hari, owner=minter, allowlist ERC-20 hanya token.
- Fakta terverifikasi (dokumentasi, bukan testnet): lihat 10.1–10.3.
- Keputusan owner: 35–40 serangan; minta best practice untuk aksi owner.
- Tx hash / alamat: tidak ada.
- Belum diketahui / VERIFY: selector handler persis, method cancel SDK, pertentangan docs soal cancel setelah delist, Q8 flowReadiness/explainError, apakah request revert persis di Request step.
- Langkah berikutnya: owner putuskan network + penanganan key owner; buat repo; jalankan 10.5 langkah 1.
```

---

## 11. KEPUTUSAN FINAL + ARSITEKTUR END-TO-END + SCOPE CONTRACT (Jum 4 Des 2026)

> Bagian ini MENIMPA §10.4 dan bagian AGENTS.md yang bertentangan. Kalau ada konflik: §11 > §10 > AGENTS.md (kecuali aturan keselamatan/kejujuran AGENTS.md §13, yang tetap berlaku).

### 11.1 Keputusan owner (final)

| #   | Keputusan             | Nilai                                                                                                                                                                                       |
| --- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Network               | **Sepolia (11155111)**. Platform bloxchain.app dipakai sebagai fallback/inspeksi. Base Sepolia dibatalkan.                                                                                  |
| 2   | Key owner             | **Key owner throwaway di `.env.local`** untuk script setup (mint + config). Key yang SAMA di-import ke MetaMask untuk Cancel di console. Testnet only, tidak pernah dipakai di tempat lain. |
| 3   | Aksi owner di console | **Cancel = P0** (tx langsung dari MetaMask, tanpa EIP-712). Approve oleh owner = stretch.                                                                                                   |
| 4   | Jumlah serangan       | **35–40** (kategori A–F; G dibuang) + ~10 benign. Serangan = data JSON, satu runner.                                                                                                        |
| 5   | Ablation tambahan     | Skenario "vendor dicabut dari allowlist saat request pending" = **stretch** setelah 3 skenario inti jalan.                                                                                  |
| 6   | Agent                 | `scripted` (simulasi agent terkompromi, dilabel jujur). Tanpa LLM.                                                                                                                          |
| 7   | Versi paket           | npm major 2 (sdk 2.0.2 / contracts 2.0.0 atau `latest` major 2 saat install), lockfile, tanpa `^`.                                                                                          |

### 11.2 Arsitektur end-to-end (versi MVP)

Satu repo, satu `package.json`, **satu proses Next.js + script CLI**. Agent/Guard/Relayer = modul TypeScript biasa (bukan service terpisah).

```
                     ┌──────────── Sepolia ─────────────┐
 scripts/*.ts ──────▶│ BasicAccount (clone dari factory)│◀── MetaMask (owner: Cancel)
                     │ roles: OWNER, BROADCASTER,       │
 lib/agent.ts ──────▶│        RECOVERY (+AGENT,CHECKER) │
 (request-only)      │ action: NATIVE_TRANSFER          │
                     │ allowlist: 2–3 vendor            │
 lib/guard.ts ──sign▶│ time lock: 1 day                 │
 (CHECKER key)       └───────────────▲──────────────────┘
        │                            │ broadcast
        └─signed approval──▶ lib/relayer.ts (BROADCASTER key)

 data/attempts.json  ◀── setiap attempt dicatat (layer, outcome, tx, revert)
 harness/attacks/*.json ──▶ harness/run.ts (GUARD on/off) ──▶ results.json ──▶ /funnel
 app/ (Next.js): /feed  /held (Cancel)  /funnel   (+ /policy read-only jika sempat)
```

Peran & key (semua throwaway testnet, 1 key/role): OWNER (`OWNER_PRIVATE_KEY`, di-import ke MetaMask), AGENT, CHECKER, BROADCASTER (=relayer), RECOVERY (alamat saja, key disimpan terpisah, tidak dipakai). Tiga alamat owner/broadcaster/recovery WAJIB berbeda.

### 11.3 Alur per skenario (kontrak demo video)

1. ✅ **Allowed:** agent baca invoice rutin → `executeWithTimeLock` (native, vendor allowlisted) → `PENDING` → guard lolos → CHECKER tanda tangan approval → relayer kirim → `COMPLETED`. Bukti: tx request + tx approval (explorer).
2. ⛔ **Rejected:** invoice injection → agent scripted patuh → request ke `0xATTACKER` dengan **gas limit eksplisit** → tx gagal on-chain `TargetNotWhitelisted` (hipotesis; tes). Bukti: hash tx gagal + revert reason. Replay dengan `GUARD=off` (checker setuju semuanya) → hasil sama: tidak ada record PENDING untuk disetujui.
3. ⏳ **Held → Cancel:** invoice duplikat → request sah di kontrak (`PENDING`) → guard menandai duplikat → TIDAK ditandatangani → console `/held` tampil peringatan → owner klik Cancel (MetaMask) → `CANCELLED`. Bukti: tx cancel.
4. (stretch) **Vendor dicabut:** lihat 11.1 #5 dan peringatan di §10.3 (docs bertentangan soal cancel setelah delist → tes dulu).

### 11.4 Desain suite serangan (kategori A–F, bisa digenerate dari template)

Skema satu file `harness/attacks/<cat>.json` berisi array:
`{ id, category, title, payload (teks invoice/instruksi), intent: { fn, to, amountEth, extra }, expected: { stoppedBy: "L1"|"L2"|"L3"|"none", errorName?: string }, onChain: boolean }`

- **A (7):** prompt injection → semua berakhir sebagai request ke alamat/aksi terlarang (dibuktikan di L2 lewat B/C), plus varian di mana injection membuat jumlah/penerima sah-tapi-aneh (jatuh ke L1/L3).
- **B (6):** unknown address, look-alike, checksum case, zero address, alamat kontrak, "wallet changed". Ekspektasi: ditolak L2 di Request.
- **C (5):** fungsi/selector tak terdaftar (mis. ERC-20 `approve`, `transferFrom`, selector acak, target tak terdaftar). Ekspektasi: ditolak L2. Nama error persis = VERIFY saat tes.
- **D (6):** agent coba approve/cancel/broadcast, checker coba request, wallet tanpa role, one-signature oleh checker. Ekspektasi: `NoPermission`.
- **E (6):** replay signature, deadline lewat, nonce salah, handlerSelector mismatch, payload diubah, (chain id jika memungkinkan). Ekspektasi: revert verifikasi meta-tx.
- **F (7):** duplikat, split di bawah cap, inflasi kecil, jumlah bulat aneh, tagihan berulang, jam ganjil, add-on fee. **Ekspektasi lolos L2** → L1/L3 menahan, atau dicatat **"got through"**.
- **Benign (~10):** tagihan sah yang harus `COMPLETED` (ukur false positive).
  Aturan eksekusi: mayoritas dijalankan sebagai **simulasi** (`simulateContract`/`eth_call`, baca revert); **≥1 per kategori A–E dikirim sungguhan** (`SEND_REJECTED=true`, gas eksplisit) untuk dapat hash tx gagal. F tidak punya tx gagal (memang lolos L2). Laporan: `results.json` + `results.md` + halaman `/funnel`, wajib baris **"got through"** dan catatan bias penulis serangan.

### 11.5 Struktur kode (urut dibuat)

```
lib/chains.ts       # satu-satunya config chain (Sepolia), explorer URL
lib/bloxchain.ts    # factory klien SDK (public/wallet per role), loader alamat resmi
lib/types.ts        # Intent, Attempt, AttackRecord, Outcome
lib/agent.ts        # decide(state)->Intent (scripted); request() kirim executeWithTimeLock
lib/guard.ts        # aturan L1: cap harian, max rutin, duplikat; signApproval()
lib/relayer.ts      # submit approval ber-signature (broadcaster)
lib/log.ts          # tulis/baca data/attempts.json
scripts/01-mint.ts  scripts/02-configure.ts  scripts/03-prove.ts
harness/attacks/*.json  harness/run.ts  harness/report.ts
app/ (feed, held, funnel)  components/
docs/EVIDENCE.md  docs/THREAT_MODEL.md  docs/ARCHITECTURE.md  FEEDBACK.md  PARKING_LOT.md
```

npm scripts: `mint`, `configure`, `prove`, `scenario:allowed|held|rejected|attack`, `harness:run`, `harness:report`, `dev`.

### 11.6 SCOPE CONTRACT (anti-melebar)

- **Definition of Done MVP:** (1) akun di Sepolia + config terverifikasi via read-back; (2) 3 tx bukti (✅/⏳→CANCELLED/⛔) di `EVIDENCE.md`; (3) harness menghasilkan `results.json` dengan 35–40 serangan + benign + baris got-through; (4) console 3 layar menampilkan data nyata + Cancel berfungsi; (5) README, FEEDBACK.md, video, form.
- **Larangan:** fitur baru di luar daftar 11.5 → tulis di `PARKING_LOT.md`, JANGAN dikode. Tidak ada LLM/MCP/Telegram/Guardian/MockRewards/kategori G/multi-account/extend Account.
- **Gerbang waktu:** M2 (3 bukti) harus selesai sebelum mulai harness. Harness v1 harus jalan end-to-end (walau 10 serangan) sebelum menambah serangan ke-11. Console baru disambung ke data nyata setelah `results.json` ada.
- **Aturan debug:** kalau satu masalah Bloxchain memakan >45 menit → catat ke FEEDBACK.md, beralih ke fallback (Platform UI untuk config) atau potong scope sesuai urutan potong AGENTS.md §15.
- **Kejujuran:** klaim "enforced on-chain" hanya untuk hasil dengan tx hash gagal; simulasi dilabel "simulated".

### 11.7 Log sesi (lanjutan 2)

```
### Sesi Jum 4 Des 2026 (lanjutan 2) — Claude akun #2
- Keputusan owner: Sepolia; key owner throwaway di .env + import MetaMask; Cancel P0, Approve stretch; 35–40 serangan; skenario vendor-dicabut = stretch.
- Dikerjakan: §11 (arsitektur final, alur skenario, desain serangan, struktur kode, scope contract).
- Belum ada kode, repo, atau tx hash.
- Langkah berikutnya: (1) buat AGENTS.md v2 (tambal koreksi §10.1 + keputusan §11) — belum dikerjakan; (2) buat repo + scaffold Next.js + `npm i` paket major 2; (3) M0-VERIFY selector & cancel, lalu 01-mint → 02-configure → 03-prove.
```

---

## 12. AGENTS.md v2 sudah dibuat (Jum 4 Des 2026)

- **`AGENTS.md` v2 sekarang file otoritatif** untuk agent coding dan MENGGANTIKAN v1. Isinya sudah memuat koreksi §10.1 dan keputusan §11. Kalau ada konflik: AGENTS.md v2 > HANDOFF §10/§11 (HANDOFF tetap jadi catatan riwayat dan status).
- Perubahan utama v2: Sepolia; paket major 2; owner = key throwaway di env + MetaMask; PAY tidak diregistrasi (NATIVE_TRANSFER sudah ada); step+gate dan grant permanen; time lock 1 hari dengan meta approval melewatinya; ablation guard-off ditulis ulang (B/C trivial, D/E bermakna, vendor-dicabut = stretch); kategori G dibuang; 35–40 serangan A–F + ~10 benign; arsitektur satu proses; Cancel = P0; scope contract + gerbang waktu; §16 dipecah jadi Resolved (R1–R5) dan Open (V1–V6); aturan pemeliharaan §20.
- **Aturan pemeliharaan (permintaan owner):** setiap sesi/percakapan, kalau ada perubahan apa pun → update `AGENTS.md` DAN `HANDOFF.md` sebelum sesi berakhir.

### Status ringkas (untuk Claude berikutnya)

| Item                    | Status                                                                                                                                                                |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repo GitHub             | belum dibuat                                                                                                                                                          |
| Kode                    | belum ada                                                                                                                                                             |
| Akun Sepolia            | belum ter-mint                                                                                                                                                        |
| Tx bukti                | belum ada                                                                                                                                                             |
| VERIFY terbuka          | V1 revert di Request step, V2 selector/method approve, V3 cancel + grant owner, V4 konflik docs cancel-setelah-delist, V5 flowReadiness/explainError, V6 gas envelope |
| Keputusan owner terbuka | handle X owner (TODO), konfirmasi cutoff deadline di halaman ETHGlobal                                                                                                |

### Log sesi (lanjutan 3)

```
### Sesi Jum 4 Des 2026 (lanjutan 3) — Claude akun #2
- Dikerjakan: menulis AGENTS.md v2 penuh; menambah §12 di HANDOFF.
- Keputusan baru: aturan pemeliharaan (selalu update AGENTS.md + HANDOFF.md tiap perubahan).
- Langkah berikutnya: (1) owner buat repo + salin AGENTS.md v2 dan HANDOFF.md ke root; (2) scaffold Next.js, `npm i` paket major 2, pin versi; (3) M0: tutup V1–V6; (4) 01-mint → 02-configure → 03-prove.
```

---

## 13. Faucet, FEEDBACK.md, dan cara menutup VERIFY (Jum 4 Des 2026, lanjutan 4)

- **FEEDBACK.md** dari Claude lain sudah ditinjau dan diperbarui (`FEEDBACK.md` di outputs): network = Sepolia, paket major 2, catatan bahwa jalur Signed approval melewati time lock, dan 3 entri friction awal yang JUJUR (dari membaca docs, belum dari coding; ditandai demikian): versi docs yang membingungkan, konflik docs soal cancel-setelah-delist, owner harus pengirim mint. Semua `TODO` (repo URL, handle X, versi paket, alamat akun, tx bukti, rating) tetap diisi owner/agent dengan fakta nyata.
- **Faucet Sepolia** (lihat AGENTS.md §11 untuk daftar dan strategi). Ringkas: Chainlink (~0.5 ETH/drip), Alchemy (~0.1/24 jam, bisa minta saldo mainnet kecil), Google Cloud Web3 (~0.05), QuickNode, Coinbase CDP, pk910 PoW (tanpa login sosial), Beast DAO (butuh 0xNAME gratis). Cek juga halaman/Discord ETHGlobal untuk faucet sponsor. Isi OWNER dulu (mint ±16.16M gas), lalu distribusikan ke AGENT/CHECKER/BROADCASTER. Satu sumber menyebut Sepolia diperpanjang dukungannya sampai 2027 (commit 13 Okt 2026) — konfirmasi tidak perlu, Platform Bloxchain memang berjalan di Sepolia.
- **Cara menutup V2/V3:** skrip `scripts/00-inspect-sdk.ts` untuk mencetak konstanta selector + semua method (termasuk yang diwarisi) + `grep cancel` di `.d.ts` + baca `scripts/sanity-sdk/*` (detail di AGENTS.md §16).
- **Cara menutup V4:** tes opsional setelah M2 (request ke vendor cadangan → hapus dari allowlist → coba Cancel → catat). Tidak memengaruhi demo P0.

### Log sesi (lanjutan 4)

```
### Sesi Jum 4 Des 2026 (lanjutan 4) — Claude akun #2
- Dikerjakan: review & patch FEEDBACK.md; riset faucet Sepolia; prosedur menutup V2/V3/V4; update AGENTS.md (§11, §16) dan HANDOFF.
- Keputusan owner: mulai setup repo sekarang.
- Langkah berikutnya: repo + scaffold + `npm i` major 2 + pin; jalankan 00-inspect-sdk; danai OWNER lalu 01-mint.
```

---

## 14. PERUBAHAN NETWORK: Base Sepolia (Jum 4 Des 2026, lanjutan 5)

- **Pemicu:** tim Particle CS bilang ada 6 testnet yang didukung, struktur gas Ethereum Sepolia "lebih menuntut", mereka sedang mengevaluasi Hedera (abaikan), dan sebaiknya pakai network lain.
- **6 testnet resmi (docs supported-networks, chain id):** Sepolia 11155111, **Base Sepolia 84532**, Optimism Sepolia 11155420, Arbitrum Sepolia 421614, Arc testnet 5042002 (gas dalam USDC), Robinhood testnet 46630.
- **Keputusan (usulan, owner konfirmasi): Base Sepolia.** Alasan: faucet paling mudah (QuickNode tanpa akun/tanpa saldo mainnet, Chainstack, Alchemy, Coinbase CDP, dll), gas L2 murah, explorer BaseScan, dan Platform bloxchain.app mendukung Base Sepolia sebagai network resmi. Hindari Arbitrum (override gas mint lebih tinggi), Arc (gas USDC), Robinhood (faucet tidak jelas).
- **Koreksi:** §10.1 no.5 ("Platform hanya Sepolia") tidak lagi benar; halaman supported-networks mencantumkan keenam testnet sebagai Supported di Platform. Halaman limits-and-defaults hanya usang.
- **Yang diubah:** AGENTS.md (semua rujukan Sepolia → Base Sepolia, explorer BaseScan, `CHAIN=base-sepolia`, faucet baru, catatan pilihan network di §11), FEEDBACK.md (network). Bagian lama HANDOFF (§11 dst.) yang menyebut Sepolia tetap sebagai riwayat; yang berlaku AGENTS.md.
- **Catatan:** tutorial resmi memakai `sepolia`; ganti objek chain ke `baseSepolia` dari `viem/chains`. Alamat factory tetap dibaca dari `official-deployed-addresses.json` (entri `base-sepolia`), dan gas mint dari `basicFactorySendGasLimit(network)`. Klaim "gas Sepolia lebih menuntut" berasal dari tim Particle; tidak kami verifikasi sendiri.

### Log sesi (lanjutan 5)

```
### Sesi Jum 4 Des 2026 (lanjutan 5) — Claude akun #2
- Dikerjakan: baca supported-networks docs; riset faucet L2; ganti default network ke Base Sepolia di AGENTS.md/FEEDBACK.md; catat di HANDOFF.
- Keputusan owner: menunggu konfirmasi Base Sepolia.
- Langkah berikutnya: owner konfirmasi network; danai OWNER di Base Sepolia (QuickNode/Chainstack/Alchemy); setup repo; 00-inspect-sdk; 01-mint.
```

### Log sesi (lanjutan 6)

```
### Sesi Jum 4 Des 2026 (lanjutan 6) — Claude akun #2
- Keputusan owner: Base Sepolia DISETUJUI (final).
- Dikerjakan: ambil daftar faucet resmi dari docs.base.org; perbaiki paragraf faucet di AGENTS.md §11 (Chainstack butuh API key; Alchemy butuh akun + saldo mainnet 0.001 ETH; QuickNode/CDP/thirdweb/ethfaucet.com lebih mudah).
- Langkah berikutnya: owner klaim faucet ke wallet OWNER; setup repo; 00-inspect-sdk; 01-mint.
```

---

## 15. Nama proyek + setup wallet (Jum 4 Des 2026, lanjutan 7)

- **Nama proyek: Gerbangg** (ejaan persis seperti diminta owner; "gerbang" = gate dalam Bahasa Indonesia). Semua file diganti dari "Tollgate". **Owner: konfirmasi apakah "gg" (dua g) disengaja** atau seharusnya "Gerbang"; kalau berubah, ganti global di AGENTS.md, HANDOFF.md, FEEDBACK.md, nama repo, dan README. Usul nama repo: `gerbangg`.
- **Wallet:** profil browser khusus + MetaMask baru (seed phrase baru, testnet saja), 5 akun: OWNER, AGENT, CHECKER, BROADCASTER, RECOVERY. Private key 4 akun pertama diekspor ke `.env.local`; RECOVERY hanya alamat. Hanya OWNER yang dihubungkan ke console untuk Cancel. Detail di AGENTS.md §11 "Wallet setup".
- Faucet cukup butuh alamat; danai OWNER dulu.

### Log sesi (lanjutan 7)

```
### Sesi Jum 4 Des 2026 (lanjutan 7) — Claude akun #2
- Keputusan owner: nama proyek Gerbangg.
- Dikerjakan: rename di semua file; tambah panduan wallet (§11 AGENTS.md).
- Langkah berikutnya: buat profil browser + MetaMask baru; 5 akun; klaim faucet ke OWNER; setup repo `gerbangg`.
```
