// Wishlists in Firebase (Firestore), used through Firebase's web API so no SDK has to load.
// Each phone signs in anonymously; the first phone to save a dancer's wishlist owns it, and the
// security rules (Santa.wish.RULES) only let that phone change it. Anyone can read a single
// wishlist, but only by its id: a hash of the draw id and the dancer's name, so no names are stored.
(function () {
  "use strict";
  const S = window.Santa;
  const MAX = 600;

  const RULES = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /wishlists/{id} {
      allow get: if true;
      allow list, delete: if false;
      allow create: if request.auth != null && valid();
      allow update: if request.auth != null && resource.data.owner == request.auth.uid && valid();

      function valid() {
        let d = request.resource.data;
        return d.keys().hasOnly(['items', 'owner', 'updated', 'draw'])
          && d.owner == request.auth.uid
          && d.items is string && d.items.size() <= ${MAX}
          && d.draw is string && d.draw.size() <= 40
          && d.updated is timestamp;
      }
    }
  }
}`;

  const ok = (cfg) => !!(cfg && cfg.projectId && cfg.apiKey);
  const authKey = (cfg) => "santa-wish-auth:" + cfg.projectId;

  function fail(code, message) { const e = new Error(message); e.code = code; return e; }
  async function detail(res) { try { const j = await res.json(); return (j.error && (j.error.message || j.error.status)) || ""; } catch (_) { return ""; } }

  // Anonymous Firebase sign-in, kept and refreshed on this phone.
  async function session(cfg) {
    let a = S.store.get(authKey(cfg), null);
    const now = Date.now();
    if (a && a.idToken && a.exp > now + 60000) return a;
    if (a && a.refreshToken) {
      const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(cfg.apiKey)}`, {
        method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(a.refreshToken)
      });
      if (r.ok) {
        const j = await r.json();
        a = { idToken: j.id_token, refreshToken: j.refresh_token, uid: j.user_id, exp: now + Number(j.expires_in) * 1000 };
        S.store.set(authKey(cfg), a);
        return a;
      }
    }
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(cfg.apiKey)}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ returnSecureToken: true })
    });
    if (!r.ok) {
      const m = await detail(r);
      if (/ADMIN_ONLY_OPERATION|OPERATION_NOT_ALLOWED|CONFIGURATION_NOT_FOUND/.test(m)) throw fail("anon-off", "Anonymous sign-in isn't turned on in Firebase (Authentication → Sign-in method → Anonymous).");
      if (/API.?KEY|INVALID_ARGUMENT/i.test(m)) throw fail("bad-key", "Firebase didn't accept the Web API key.");
      throw fail("signin", "Couldn't sign in to Firebase" + (m ? ": " + m : "."));
    }
    const j = await r.json();
    a = { idToken: j.idToken, refreshToken: j.refreshToken, uid: j.localId, exp: now + Number(j.expiresIn) * 1000 };
    S.store.set(authKey(cfg), a);
    return a;
  }

  const docId = async (drawId, name) => (await S.sha256hex("wish:" + drawId + ":" + name)).slice(0, 28);
  const docUrl = (cfg, id) => `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.projectId)}/databases/(default)/documents/wishlists/${id}?key=${encodeURIComponent(cfg.apiKey)}`;

  // -> { items, exists, mine }
  async function read(cfg, drawId, name) {
    const r = await fetch(docUrl(cfg, await docId(drawId, name)), { cache: "no-store" });
    if (r.status === 404) return { items: "", exists: false, mine: false };
    if (!r.ok) throw fail("read", "Couldn't load the wishlist.");
    const f = (await r.json()).fields || {};
    const me = S.store.get(authKey(cfg), null);
    const owner = f.owner && f.owner.stringValue;
    return { items: (f.items && f.items.stringValue) || "", exists: true, mine: !!(me && owner && me.uid === owner) };
  }

  async function write(cfg, drawId, name, items) {
    items = String(items).slice(0, MAX);
    const a = await session(cfg);
    const body = { fields: {
      items: { stringValue: items },
      owner: { stringValue: a.uid },
      updated: { timestampValue: new Date().toISOString() },
      draw: { stringValue: drawId }
    } };
    const r = await fetch(docUrl(cfg, await docId(drawId, name)), {
      method: "PATCH", headers: { Authorization: "Bearer " + a.idToken, "Content-Type": "application/json" }, body: JSON.stringify(body)
    });
    if (r.status === 403) throw fail("owned", "This wishlist was started on another phone, so it can only be changed there.");
    if (!r.ok) { const m = await detail(r); throw fail("write", "Couldn't save the wishlist" + (m ? ": " + m : ".")); }
  }

  // Organiser's "Test connection": checks the key, the rules and anonymous sign-in.
  async function test(cfg) {
    if (!ok(cfg)) throw fail("config", "Enter both the project ID and the Web API key.");
    const r = await fetch(docUrl(cfg, "connection-test"), { cache: "no-store" });
    if (r.status === 403) throw fail("rules", "Firestore refused to read. Paste the security rules below into Firestore → Rules and press Publish.");
    if (r.status === 400 || r.status === 401) throw fail("bad-key", "Firebase didn't accept the project ID or Web API key.");
    if (r.status === 404) {
      const m = await detail(r);
      if (/database|project/i.test(m) && !/document/i.test(m)) throw fail("no-db", "No Firestore database found. Create one under Build → Firestore Database.");
    } else if (!r.ok) throw fail("read", "Firestore error " + r.status + ".");
    await session(cfg);
    return true;
  }

  S.wish = { ok, read, write, test, RULES, MAX };
})();
