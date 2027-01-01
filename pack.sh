#!/bin/bash
# Package the extension as a ZIP: dist/nepali-calendar@tithinep.zip
set -euo pipefail
cd "$(dirname "$0")"

UUID=$(python3 -c "import json;print(json.load(open('metadata.json'))['uuid'])")
mkdir -p dist
rm -f "dist/$UUID.zip"
zip -r "dist/$UUID.zip" extension.js metadata.json LICENSE README.md src \
    -x 'src/**/.*' > /dev/null
unzip -l "dist/$UUID.zip"
