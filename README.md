# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/aam110/makefun-iban-20261217/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/aam110/makefun-iban-20261217/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Bounty: https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9

Single-pass byte-LUT IBAN validator: one synchronous read of the input
Buffer, one write of a pre-allocated output Buffer. Lines that are already
certainly INVALID (bad leading letters, illegal character, letter in the
check digits, length over 34) exit early via a native scan to the next LF;
lines that can still be valid accumulate the mod-97 checksum with deferred
reduction, folding the first four characters in at the end
(`body * 10^6 + head`). No regex, no BigInt, no per-line string allocation.
