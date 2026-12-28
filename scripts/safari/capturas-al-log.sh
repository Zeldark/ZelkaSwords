#!/bin/bash
# Escribe las capturas de safari-out/ en el registro de Actions como JPG en base64 (para verlas sin bajar el ZIP).
cd "${SAFARI_OUT:-safari-out}" || exit 0
for f in *.png *.jpg; do
  [ -f "$f" ] || continue
  sips -s format jpeg -s formatOptions 60 -Z 1100 "$f" --out "/tmp/$f.jpg" > /dev/null
  echo "@@IMG $f"
  base64 -i "/tmp/$f.jpg" | fold -w 4000 | sed 's/^/@@B /'
done
