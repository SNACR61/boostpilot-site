// Shared data. Set priceApi to the BoostPilot panel's public price URL
// (https://<api-host>/api/public/prices/<user-id>) and the calculator follows the panel's price table.
// stepCents/stepHours below are only the fallback while that URL is empty or unreachable.
window.SITE = {
  shopName: 'BoostPilot',
  eldoradoUrl: 'https://www.eldorado.gg/users/Sparcity',
  // empty until the live seller's id is known: https://panel.boostpilot.pro/api/public/prices/<live user id>
  // (a local 127.0.0.1 URL here makes every visitor's browser hit their own machine and log an error)
  priceApi: '',
  // numbers from the seller's Eldorado profile (2026-11-10); null hides the rating badge and the reviews section
  stats: { rating: '100%', reviews: 351 },
  // verbatim from the seller's public Eldorado reviews page (names masked by Eldorado)
  reviews: [
    { name: "Lig***", type: "Rank Boost", text: "best boost ever i double ranked up and he played nonstop until i went from b1 to s2 recommend (im not a bot the guy is just nice) also please buy him a coffee because i ordered donuts before he finished so i couldnt" },
    { name: "Sal***", type: "Rank Boost", text: "Most GOATED man alive so kind love this person" },
    { name: "Sei***", type: "Rank Boost", text: "Got to the rank i asked, was strong in game and it was done very fast. Great boosting" },
    { name: "Dar***", type: "Rank Boost", text: "Made me confidence for my first time paying a boost, good player, streamed all game and very fast. Best in eldorado as a know" },
    { name: "Har***", type: "Rank Boost", text: "amazing booster with great energy got the rank within the promised time and did not disappoint 🤍" },
    { name: "Abo***", type: "Rank Boost", text: "arguably the best booster I ever worked with, been active on the site for years and sparcity is one of the best by a mile!!" },
    { name: "New***", type: "Rank Boost", text: "So good got done in less than 10 hours super kind and rlly good at the game <3" },
    { name: "kya***", type: "Rank Boost", text: "Amazing dude, he got the order done so fast and match mvp all the games, hes crazy at the game and hes so friendly and communicates and listens to everything you need, hes definintely my main booster from now on and so should you!" },
    { name: "Lig***", type: "Rank Boost", text: "Booster very fast and good" },
    { name: "Puf***", type: "Points", text: "Very fast and successful, thank you!" },
    { name: "Dar***", type: "Rank Boost", text: "Helpful and responsive" },
    { name: "Sha***", type: "Rank Boost", text: "Good communication" }
  ],
  tiers: ['Iron','Bronze','Silver','Gold','Platinum','Diamond','Ascendant','Immortal','Radiant'],
  // one price/time per division step, Iron 1 -> Iron 2 (index 0) .. Immortal 3 -> Radiant (index 23); same shape as the panel
  stepCents: [300,300,300,350,350,350,450,450,450,600,600,600,800,800,800,1200,1200,1200,1800,1800,1800,3000,3000,3000],
  stepHours: [4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4,4],
  maxTargetRank: 24,
  floorCents: 500,
  globalPct: 0,
  method: { duo: { enabled: true, pct: 40 } },
  // checkbox extras: id -> panel option id; kind/value as in the panel (percent, or fixed cents)
  extras: [
    { id: 'duo',    label: 'Duo Queue (play with the booster)', method: 'duo' },
    { id: 'stream', label: 'Stream my Boost',                   option: 'stream',         kind: 'percent', value: 5 },
    { id: 'agents', label: 'Pick Your Agents',                  option: 'specificAgents', kind: 'percent', value: 15 },
    { id: 'offline',label: 'Appear Offline',                    option: 'offlineMode',    kind: 'percent', value: 5 },
    { id: 'solo',   label: 'Solo Queue Only',                   option: 'soloQueue',      kind: 'percent', value: 20 }
  ]
};
// Panel prices replace the fallback before the sections render (scripts wait on SITE.ready).
window.SITE.ready = (function (S) {
  if (!S.priceApi) return Promise.resolve();
  return fetch(S.priceApi).then(function (r) { return r.ok ? r.json() : Promise.reject(); }).then(function (p) {
    S.stepCents = p.stepCents; S.stepHours = p.stepHours; S.floorCents = p.floorCents; S.globalPct = p.globalPct;
    S.maxTargetRank = p.radiantEnabled ? 24 : p.maxTargetRank;
    S.method = p.methods;
    S.extras = S.extras.filter(function (e) { return e.method ? p.methods[e.method].enabled : true; }).map(function (e) {
      return e.option ? Object.assign({}, e, { kind: p.options[e.option].kind, value: p.options[e.option].value }) : e;
    });
  }).catch(function () {});
})(window.SITE);
