#!/bin/sh
# chmod a+x package-extensions.sh

ver="$(cat manifest.json | jq -r '.version')" #need installed - jq
# need after git push
# ver="$(git show HEAD:manifest.json | grep '"version"' | cut -d\" -f4)"
filename="/tmp/builder-context-search-${ver}.zip"
# TODAY=$(date)

echo "Zipping extension..."
rm $filename
zip -q -r $filename \
                  _locales \
                  css/libs/*/*.css \
                  css/*/*.css \
                  css/*.css \
                  html/*.html \
                  js/*.js \
                  js/options/*.js \
                  js/libs/*.js \
                  manifest.json \
                  images/*.png \
                  icons/*.svg \
                  icons/16.png \
                  icons/48.png \
                  icons/128.png \
 --exclude="*/-*.*" \
#  -x \*.DS_Store
# -z $TODAY

echo "Compressed $filename"
