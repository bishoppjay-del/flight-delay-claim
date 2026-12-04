(function (global) {
  "use strict";

  function hav(a, b) {
    var R = 6371, r = Math.PI / 180;
    var dl = (b[2] - a[2]) * r, dn = (b[3] - a[3]) * r;
    var x = Math.sin(dl / 2) * Math.sin(dl / 2) +
      Math.cos(a[2] * r) * Math.cos(b[2] * r) * Math.sin(dn / 2) * Math.sin(dn / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(x)));
  }

  function find(code) {
    for (var i = 0; i < AIRPORTS.length; i++) if (AIRPORTS[i][0] === code) return AIRPORTS[i];
  }

  // EU261: depart EU/EEA/CH (any carrier) or arrive there on an EU carrier.
  // UK261: depart UK (any carrier) or arrive in the UK on a UK carrier only.
  // An arrival into the UK from a third country on an EU carrier is not covered by either.
  function schemesFor(fromReg, toReg, air) {
    var s = [];
    if (fromReg === "EU" || (toReg === "EU" && air === "EU")) s.push("EU261");
    if (fromReg === "UK" || (toReg === "UK" && air === "UK")) s.push("UK261");
    return s;
  }

  function pickScheme(schemes, fromReg) {
    if (schemes.indexOf("UK261") > -1 && fromReg === "UK") return "UK261";
    return schemes[0];
  }

  function bandFor(distance, fromReg, toReg, scheme) {
    if (distance <= 1500) return 0;
    var intra = scheme === "EU261" ? (fromReg === "EU" && toReg === "EU")
                                  : (fromReg === "UK" && toReg === "UK");
    if (distance <= 3500 || intra) return 1;
    return 2;
  }

  function art72Window(band) { return [2, 3, 4][band]; }

  var SCOPE_TXT = "EU261 covers flights departing the EU (plus EEA/Switzerland in this tool) on any airline, and flights arriving there on an EU airline. UK261 covers flights departing the UK on any airline, and flights arriving in the UK on a UK airline. An arrival into the UK from a third country is covered only on a UK airline — not on an EU airline.";

  function compute(a, b, air, ev, hours, extra, reroute) {
    if (!a || !b || a[0] === b[0]) {
      return { error: "Pick two different airports." };
    }
    var d = Math.round(hav(a, b));
    var schemes = schemesFor(a[4], b[4], air);
    var result = { distance: d, schemes: schemes };
    if (!schemes.length) {
      result.covered = false;
      result.message = "Probably not covered. " + SCOPE_TXT +
        " Check your local rules: in Australia the ACCC explains consumer guarantees that can apply to delayed or cancelled flights.";
      return result;
    }
    var scheme = pickScheme(schemes, a[4]);
    var band = bandFor(d, a[4], b[4], scheme);
    var amt = (scheme === "UK261" ? [220, 350, 520] : [250, 400, 600])[band];
    var cur = scheme === "UK261" ? "£" : "€";
    var win = art72Window(band);
    var note = "";
    result.covered = true;
    result.scheme = scheme;
    result.band = band;
    result.currency = cur;

    var ok = ev === "cancel" || ev === "denied" || hours >= 3;
    if (!ok) {
      result.eligible = false;
      result.amount = 0;
      result.message = "Under 3 hours late at your final destination. Delay compensation starts at 3 hours arrival delay. You may still be owed meals and care while you waited.";
      return result;
    }

    if (ev === "delay" && band === 2 && hours < 4) {
      amt = amt / 2;
      note = " (halved under Article 7(2): long-haul delay of 3 to 4 hours)";
    } else if ((ev === "cancel" || ev === "denied") && reroute && hours <= win) {
      amt = amt / 2;
      note = " (halved under Article 7(2): re-routing arrived within " + win +
        " hours of the original scheduled arrival)";
    }

    result.eligible = true;
    result.amount = amt;
    result.note = note;
    if (extra) {
      result.extraordinaryClaimed = true;
      result.message = "Extraordinary circumstances claimed. Severe weather, air traffic control restrictions, security risks and strikes by third parties (for example air traffic control or airport staff) can remove compensation. A strike by the airline’s own staff that a union called is not extraordinary (CJEU C-28/20, 2023). Most technical faults usually are not either. Ask the airline for the specific reason in writing.";
    } else {
      result.message = "Likely claim: " + cur + amt + " per passenger under " + scheme + note + ".";
    }
    return result;
  }

  global.FDC = { hav: hav, find: find, schemesFor: schemesFor, pickScheme: pickScheme,
    bandFor: bandFor, art72Window: art72Window, compute: compute, SCOPE_TXT: SCOPE_TXT };

  if (typeof document === "undefined") return;

  function opt(sel) {
    AIRPORTS.slice().sort(function (x, y) { return x[1].localeCompare(y[1]); })
      .forEach(function (p) {
        var o = document.createElement("option");
        o.value = p[0];
        o.textContent = p[1] + " (" + p[0] + ")";
        sel.appendChild(o);
      });
  }

  var f = document.getElementById("from"), t = document.getElementById("to");
  opt(f); opt(t); f.value = "LHR"; t.value = "SIN";

  document.getElementById("calc").addEventListener("submit", function (e) {
    e.preventDefault();
    var a = find(f.value), b = find(t.value);
    var air = document.getElementById("airline").value;
    var ev = document.getElementById("event").value;
    var h = parseFloat(document.getElementById("hours").value || "0");
    var ex = document.getElementById("extra").checked;
    var rr = document.getElementById("reroute").checked;
    var out = document.getElementById("result");
    var r = compute(a, b, air, ev, h, ex, rr);
    if (r.error) { out.innerHTML = "<p>" + r.error + "</p>"; return; }
    var html = "<p><b>Distance:</b> about " + r.distance.toLocaleString() + " km (great-circle).</p>";
    if (!r.covered) {
      out.innerHTML = html + "<p class=\"no\"><b>Probably not covered.</b> " +
        r.message.replace("Probably not covered. ", "") + "</p>";
      return;
    }
    if (!r.eligible) {
      out.innerHTML = html + "<p class=\"no\"><b>" + r.message.split(". ")[0] + ".</b> " +
        r.message.slice(r.message.indexOf(". ") + 2) + "</p>";
      return;
    }
    if (r.extraordinaryClaimed) {
      out.innerHTML = html + "<p class=\"warn\"><b>Extraordinary circumstances claimed.</b> " +
        r.message.replace("Extraordinary circumstances claimed. ", "") +
        "</p><p>If the reason turns out to be ordinary, the figure would be <b>" +
        r.currency + r.amount + "</b> per passenger under " + r.scheme + (r.note || "") + ".</p>";
      return;
    }
    out.innerHTML = html + "<p class=\"yes\"><b>Likely claim: " + r.currency + r.amount +
      " per passenger</b> under " + r.scheme + (r.note || "") +
      ".</p><p>That is fixed compensation on top of meals, care and a refund or re-route. Claim directly with the airline first; claim companies often keep 25 to 35%.</p>" +
      "<p><a class=\"btn\" href=\"https://payhip.com/b/q1hYn?utm_source=flight-delay-claim&utm_medium=result\">Get the claim letter kit</a></p>";
  });
})(typeof window !== "undefined" ? window : global);
