import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { join } from "node:path";

// Fastest Bulk IBAN Checksum Validator.
// One synchronous read, one write. Single pass over the input Buffer with a
// byte LUT, early exit (native indexOf to the next LF) for lines that are
// already certainly INVALID, and deferred mod-97 reduction for the rest.
// The first four characters are folded in at the end: in the rotated
// number their 6-digit expansion lands last, so the checksum is
// (body * 10^6 + head) % 97 with 10^6 % 97 = 27.
//
// LUT encoding (Int8): space = -2, invalid = -1, digit = 0..9,
// letter (either case) = 10..35. Ranges are exact: '[' (91), '@' (64),
// '`' (96) and '{' (123) stay invalid.
const T = new Int8Array(256).fill(-1);
T[32] = -2;
for (let c = 48; c <= 57; c++) T[c] = c - 48;
for (let c = 65; c <= 90; c++) T[c] = c - 55;
for (let c = 97; c <= 122; c++) T[c] = c - 87;

function main() {
  const inDir = process.env.MAKEFUN_INPUT_DIR ?? "/input";
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const name = readdirSync(inDir).find((f) => f.endsWith(".in"));
  const b = readFileSync(join(inDir, name));
  const N = b.length;

  // Pre-allocated output, grown only if a test is mostly tiny lines
  // (worst case "XX INVALID\n" per 1-byte empty line).
  let cap = (N >> 1) + (N >> 3) + 1024;
  let out = Buffer.allocUnsafe(cap);
  let o = 0;
  let i = 0;

  while (i < N) {
    if (o + 11 > cap) {
      const bigger = Buffer.allocUnsafe(cap * 2);
      out.copy(bigger, 0, 0, o);
      out = bigger;
      cap *= 2;
    }
    let pos = 0; // non-space characters seen on this line
    let acc = 0; // body checksum accumulator (deferred reduction)
    let head = 0; // 6-digit expansion of the first four characters
    let cc0 = 88; // 'X'
    let cc1 = 88;
    let bad = 0; // 1 = leading letters failed (XX), 2 = failed after CC known

    while (i < N) {
      const c = b[i++];
      if (c === 10) break;
      if (c === 32) continue;
      const t = T[c];
      if (pos < 4) {
        if (pos < 2) {
          if (t < 10) { bad = 1; break; }
          if (pos === 0) { cc0 = c >= 97 ? c - 32 : c; head = t * 100; }
          else { cc1 = c >= 97 ? c - 32 : c; head += t; }
        } else {
          if (t < 0 || t > 9) { bad = 2; break; }
          head = head * 10 + t;
        }
      } else {
        if (t < 0 || pos > 33) { bad = 2; break; }
        acc = t < 10 ? acc * 10 + t : acc * 100 + t;
        // Deferred reduction at 1e7: acc stays a small integer (after
        // the widest step, x100 + 35, it is <= 1,000,000,035), so the
        // arithmetic never leaves V8's Smi range, while the % 97 runs
        // only every ~7 expansion digits instead of per character.
        // (Measured locally: a 1e12 threshold is much slower cold.)
        if (acc > 10000000) acc %= 97;
      }
      pos++;
    }
    if (bad) {
      const nl = b.indexOf(10, i);
      i = nl < 0 ? N : nl + 1;
    }

    // Length 15..34: pos > 33 already exited as bad, so only pos >= 15
    // remains to check here.
    const valid = !bad && pos >= 15 &&
      ((acc % 97) * 27 + (head % 97)) % 97 === 1;
    if (bad === 1 || pos < 2) { out[o++] = 88; out[o++] = 88; }
    else { out[o++] = cc0; out[o++] = cc1; }
    out[o++] = 32;
    if (valid) {
      out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73;
      out[o++] = 68; out[o++] = 10;
    } else {
      out[o++] = 73; out[o++] = 78; out[o++] = 86; out[o++] = 65;
      out[o++] = 76; out[o++] = 73; out[o++] = 68; out[o++] = 10;
    }
  }

  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, name.slice(0, -3) + ".out"), out.subarray(0, o));
}

main();
