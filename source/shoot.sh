#!/bin/bash
# shoot.sh <fps> <seconds> <out>: four Chromes, one quarter of the film each, then check that no frame is missing
set -e; cd "$(dirname "$0")"; fps=$1; len=$2; out=$3; rm -rf "./$out"; mkdir "$out"; pids=()
for i in 0 1 2 3; do a=$(node -p "Math.round($fps*$len*$i/4)/$fps"); b=$(node -p "Math.round($fps*$len*($i+1)/4)/$fps"); node shoot-one.mjs $fps $a $b "$out" < /dev/null & pids+=($!); done
for p in "${pids[@]}"; do wait $p; done
want=$(node -p "Math.round($fps*$len)"); have=$(ls "$out" | wc -l); echo "frames $have of $want"; [ "$have" = "$want" ]; sleep 2; rm -rf chrome-* 2>/dev/null || true  # a Chrome may still be closing
