# Is zip mein kya hai
Sirf wahi files hain jo badli hain ya nayi hain. Folder ka structure repo jaisa hi hai.
GitHub par: repo -> **Add file -> Upload files** -> zip extract karke andar ke folders/files drag karein -> **Commit changes**.
(Ya developer ho to: `git apply urlshort-fixes.patch`)
Pehle wala version upload kar chuke hain to bhi poori files dobara upload kar dein, wo replace ho jayengi.

# Karne ka sahi order
1. Cloudflare Worker mein `worker/worker.js` ka poora naya code paste karke Deploy. (TURNSTILE_SECRET pehle se set hai to wahi rehne dein.)
2. GitHub par baaki saari files upload + commit. Actions tab mein hara tick aane tak 1-2 minute ruko.
3. Search Console -> Sitemaps -> purana `sitemap_index.xml` Remove.
4. Test: `Ctrl+F5` karke urlshort.tr kholo, link shorten karo.

# Human-check ka error ab kyun nahi aayega
- Turnstile ab page load hote hi khud start hota hai (widget chhupa rehta hai, sirf zaroorat par dikhta hai).
- Token ready na ho aur user Shorten daba de to site chup-chaap wait karti hai aur token aate hi khud submit karti hai.
- Server token reject kare to site naya token leke ek baar khud dobara koshish karti hai.
- Agar worker mein secret galat ho ya Cloudflare down ho, to worker visitor ko rokta nahi (rate-limit chalta rehta hai) aur Worker Logs mein warning likhta hai.
- Message sirf tab dikhega jab Turnstile load hi na ho sake (ad-blocker/offline) ya server do baar refuse kare.

# Rollback
GitHub -> Commits -> us commit par **Revert**. Worker: Cloudflare -> Worker -> Deployments -> purana version Rollback.

# Haath se karna baaki (zip mein nahi)
- Consent banner (CMP) AdSense/Analytics chalu karne se pehle.
- GSB_KEY (Google Safe Browsing) Cloudflare mein.
- Cloudflare WAF rate-limit rule / Bot Fight Mode (SECURITY-SETUP.md section B).
