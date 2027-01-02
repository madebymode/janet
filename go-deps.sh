#!/bin/sh
set -eu

# Update each module and refresh any existing vendored dependencies for Traefik.
find . -name go.mod -not -path '*/vendor/*' -not -path '*/.git/*' -execdir sh -c 'GOTOOLCHAIN=auto go get go@latest && go get toolchain@patch && go get -u all && go mod tidy && if [ -d vendor ]; then go mod vendor; fi' \;
