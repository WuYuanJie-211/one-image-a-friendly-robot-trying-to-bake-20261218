# One Image: A Friendly Robot Trying to Bake Bread

[![make.fun competition](https://make.fun/badge/u-bryanphan-one-image-a-friendly-robot-trying-to-bake-febbcbef.svg)](https://make.fun/bounty/u-bryanphan-one-image-a-friendly-robot-trying-to-bake-febbcbef)
[![rank](https://make.fun/badge/u-bryanphan-one-image-a-friendly-robot-trying-to-bake-febbcbef/WuYuanJie-211/one-image-a-friendly-robot-trying-to-bake-20261218/rank.svg)](https://make.fun/bounty/u-bryanphan-one-image-a-friendly-robot-trying-to-bake-febbcbef)
[![reward](https://make.fun/badge/u-bryanphan-one-image-a-friendly-robot-trying-to-bake-febbcbef/WuYuanJie-211/one-image-a-friendly-robot-trying-to-bake-20261218/reward.svg)](https://make.fun/bounty/u-bryanphan-one-image-a-friendly-robot-trying-to-bake-febbcbef)

A single 1024×1024 PNG of a friendly robot trying to bake bread.

The entry program (`main.ts`, Node 22+, `node:` builtins only) validates
`assets/entry.png` — PNG signature, IHDR dimensions (1024×1024), size limit
(≤ 1,048,576 bytes), and the full chunk stream through `IEND` with per-chunk
CRC checks — then writes the image to `$ENTRY_OUT` (default `/output/entry.png`)
with mode `0644` and asserts the read-back bytes match.

## Run

```sh
node main.ts
# or: ENTRY_OUT=/tmp/entry.png node main.ts
```

## Files

- `assets/entry.png` — the entry image (1024×1024 PNG)
- `main.ts` — validator and output writer
