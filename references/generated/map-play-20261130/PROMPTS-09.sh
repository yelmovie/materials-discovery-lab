#!/bin/zsh
# One image at a time through the shared gpt-image lane. Finished files are skipped on re-run.
cd "/Volumes/T7 Shield/iscreammedia_sc34/9 things"
A=".tmp/map-upgrade-20261130/art"
MAP=".tmp/finale-once-20261122/shots-live/s1-map-after-10s.png"
SAMPLE="/Volumes/T7 Shield/iscreammedia_sc34/_scratch/map-ideas-20261129/01-node-map.png"
BAR="/Volumes/T7 Shield/iscreammedia_sc34/_scratch/map-ideas-20261129/12-combo-3-6-9.png"
STYLE="Match the reference game map exactly: detailed cozy fantasy pixel art with soft painterly shading, warm golden light from the upper left, dark brown outlines, brass and cream stone materials. Fully transparent background, no ground, no cast shadow outside the object, no text, no letters, no numbers. Every item is complete, not cropped, with wide empty transparent space between items so they never touch."
gen(){ # name refs... prompt
 local name=$1; shift; local prompt=${@[-1]}; local refs=(); for r in ${@[1,-2]}; do refs+=(-i "$r"); done
 [[ -f $A/$name.png ]] && { echo "skip $name"; return; }
 for try in 1 2 3; do
  LOCK_WAIT=2400 "/Volumes/T7 Shield/DevMaintenance/run-lock.sh" gpt-image "/Volumes/T7 Shield/AI-Skills/custom/gpt-imagegen/scripts/gpt-image.sh" -o "$A/$name.png" "${refs[@]}" "$prompt" </dev/null >>$A/jobs.log 2>&1
  [[ -f $A/$name.png ]] && { echo "done $name $(date +%H:%M)"; return; }
  echo "retry $name ($try)"; sleep 5
 done
 echo "FAILED $name"
}
gen medals "$SAMPLE" "$MAP" "Sprite sheet of 6 separate game map node medallions in a 3 by 2 grid. Each one is a big round stone medallion seen from the same three-quarter top-down angle as the round stone platforms in the first reference: thick cream stone disc with a visible side edge, a polished gold rim, glossy highlight. On top of each disc sits one chunky icon: (1) a teal potion flask, (2) a glowing cyan crystal cluster, (3) the head of a small mischievous purple robot with a round antenna, (4) a wooden treasure chest with gold trim and a sparkle, (5) a small campfire on logs, (6) nothing, an empty disc. $STYLE"
gen badges "$SAMPLE" "$MAP" "Sprite sheet of 6 separate small game UI pieces in a 3 by 2 grid: (1) a round green badge with a white check mark and gold rim, (2) a round steel-grey badge with a padlock, (3) a faceted golden star gem with a warm glow, (4) a single round glowing golden bead like the path dots in the first reference, (5) a white-gold four-point sparkle burst, (6) a ring of soft golden light rays bursting outward. $STYLE"
gen abilities "$BAR" "$MAP" "Sprite sheet of 6 separate round game ability buttons in a 3 by 2 grid, like the glowing round buttons in the bottom bar of the first reference. Each is a thick round brass-rimmed button with a cream enamel face and one chunky icon: (1) an open navy blue umbrella with a wooden handle, (2) a clear glass window pane in a thin brass frame, see-through, (3) a tall clear glass jar filled with blue water, (4) a brass hand air pump with a small white puff of air, (5) a soft coral-red rubber block, (6) an empty button with no icon. $STYLE"
gen barframe "$BAR" "$MAP" "One wide horizontal empty game toolbar panel like the cream and brass bar at the bottom of the first reference, but completely empty: a long rounded tray of carved cream stone with a brass rim and small rivets, rounded ends, viewed straight on, about five times wider than tall. Nothing inside it. $STYLE"
gen props1 "$MAP" "public/assets/generated/umbrella.webp" "Sprite sheet of 6 separate small props in a 3 by 2 grid, each standing on a tiny patch of grass: (1) an open navy blue umbrella with a wooden handle, tilted, with blue water drops bouncing off the cloth, (2) a small brass display stand holding an opaque wooden board that hides what is behind it, (3) the same brass display stand holding a clear see-through glass pane, (4) a springy coral-red rubber pad on a round brass base like a small trampoline, (5) a flat empty clear air pouch lying under a small wooden lid, (6) the same clear air pouch fully inflated like a pillow, lifting the wooden lid up. $STYLE"
gen props2 "$MAP" "public/assets/generated/lab-glass.webp" "Sprite sheet of 4 separate small props in a 2 by 2 grid: (1) a wide shallow glass basin filled with a low layer of blue water, (2) the same wide shallow glass basin, empty, (3) a tall narrow clear glass cylinder jar, empty, (4) the same tall narrow glass cylinder filled high with blue water, two thirds full. Same scale for all four. Plain objects only: no fog, no haze, no glow, no mist and no background tint around or between them. $STYLE"
gen album "$MAP" "public/assets/reward-cards/card-1-materials.webp" "One open hardcover card album book seen from directly above, lying flat, filling the frame: brown leather cover edge with gold corner fittings, two blank cream parchment pages with a soft center fold and a red ribbon bookmark, light ornamental border lines near the page edges, the middle of both pages left empty. Landscape, about 16 by 9. $STYLE"
gen ornament "$MAP" "Sprite sheet of 2 separate items side by side: (1) a golden trophy statue for a fantasy workshop village: a shining golden crystal held up by laurel leaves on a carved stone pedestal with a small blank brass plate, (2) a wide blank gold ribbon banner with forked ends and a red wax-seal star in the middle, front view. $STYLE"
echo ALL-DONE
