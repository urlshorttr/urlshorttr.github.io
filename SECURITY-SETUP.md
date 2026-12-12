# Security setup (ek baar, Cloudflare mein)

## A. Naya link-service code (worker/worker.js)
1. Cloudflare -> Workers & Pages -> apna worker (urlshort) -> **Edit code**.
2. Purana code poora delete karein. Repo ki `worker/worker.js` file ka poora text paste karein.
3. **Deploy**. Settings -> Variables mein purane variables waise hi rehne dein (ALLOWED_ORIGINS, PUBLIC_BASE, PASSTHROUGH).
4. ALLOWED_ORIGINS mein dono hone chahiye: `https://urlshort.tr,https://www.urlshort.tr`

Isse: phishing jaise endings (paypal, bank, login...), dusre shorteners, look-alike addresses, IP addresses
aur Google Safe Browsing ki list ke links (agar key lagayi) refuse hote hain. Bina Origin wali bot requests band.
Short links ko Google index nahi karta (noindex). Site ke pages par security headers lagte hain.

## A2. Turnstile secret (NAYA, zaroori)
Worker mein ab human-check asli mein verify hota hai.
1. Cloudflare -> Turnstile -> apni site/widget kholein -> **Secret key** copy karein (site key nahi, secret key).
2. Workers & Pages -> apna worker -> Settings -> Variables and Secrets -> **Add** -> Type: **Secret**, Name: `TURNSTILE_SECRET`, Value: wo secret key. Deploy.
3. Agar secret galat ho ya Cloudflare ka Turnstile down ho, to worker visitor ko **rokta nahi** (rate-limit chalta rehta hai) aur Worker Logs mein `Turnstile set-up or service problem` warning likhta hai. Bots tab nahi rukte, isliye kabhi-kabhi Logs dekh lein. Ye step worker deploy karne se **pehle** karein. Secret nahi hoga to check skip ho jata hai (site chalti rahegi, par bots nahi rukenge).
4. Test: `curl -X POST https://urlshort.tr/api/shorten -H "Origin: https://urlshort.tr" -H "Content-Type: text/plain" -d '{"url":"https://example.com/x"}'` -> `errorcode 7` aana chahiye.

## A3. Purane addresses ka redirect
`worker.js` ke upar `MOVED` list mein purani site ke addresses (`/url-click-counter/` -> `/link-click-counter/` waghairah) 301 se naye par jate hain. Nayi purani URL mile (Search Console -> Indexing -> Pages -> Not found (404)) to bas ek line `MOVED` mein jodein.

## A4. CSP
`harden()` mein `Content-Security-Policy-Report-Only` lagi hai (sirf browser console mein warning deti hai, kuch todti nahi). Kuch hafte console saaf rahe to header ka naam `Content-Security-Policy` kar dein. AdSense/Analytics chalu karein to unke domains policy mein jodne padenge.

## B. Cloudflare dashboard (urlshort.tr -> Security)
1. **WAF -> Rate limiting rules -> Create rule**: Naam "shorten limit", When: URI Path equals `/api/shorten`,
   Rate: 10 requests per 10 seconds, Action: Block for 10 minutes. Save.
2. **Bots -> Bot Fight Mode: ON**.
3. **SSL/TLS -> Edge Certificates -> Always Use HTTPS: ON**.

## C. Optional: Google Safe Browsing key (free)
Google Cloud Console mein "Safe Browsing API" enable karke API key banayein.
Worker -> Settings -> Variables and Secrets -> Add **Secret** `GSB_KEY` = key.

## D. Kisi link ko hatana
Cloudflare -> Workers & Pages -> KV -> LINKS namespace -> View -> `l:abc123` wali entry delete karein.
Spam domain block karna ho to Worker variable `BLOCKED_DOMAINS` mein domain likhein (comma se alag).

## E. Negative SEO (competitor spam backlinks)
Google zyadatar spam links ignore karta hai. Search Console -> Security issues aur Links report mahine mein ek baar dekhein.
Disavow sirf tab karein jab aapko sach mein bahut zyada ganda links dikhein ya manual action ka message aaye.
