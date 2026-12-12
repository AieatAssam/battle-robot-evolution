#!/usr/bin/env bash
# Read only generated board data via stdin. No checkout or token in the container.
set -euo pipefail
for option in --founder --memory --filtered; do
  echo "Checking $option"
  node sample.mjs "$option" | docker run --platform linux/amd64 --network none -i --rm \
    --entrypoint /bin/sh ghcr.io/kicad/kicad:9.0 -ec '
    cd /tmp
    cat > relay.kicad_pcb
    kicad-cli version
    /usr/bin/python3 -c "import pcbnew as p; b=p.LoadBoard(\"relay.kicad_pcb\"); p.ZONE_FILLER(b).Fill(b.Zones()); p.SaveBoard(\"filled.kicad_pcb\",b)"
    status=0
    kicad-cli pcb drc --severity-error --exit-code-violations -o report.txt filled.kicad_pcb || status=$?
    cat report.txt
    exit "$status"'
done
