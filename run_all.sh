set -e
cd /home/user/true-scale-shorts
for k in 1_mini_moon 2_voyager 3_apophis 4_sunspot 5_humans_vanish 6_fortnite_sun; do
  python3 build_hf.py $k
  (cd hf_$k && npx hyperframes check --json > ../final/check_$k.json 2>/dev/null || true)
  (cd hf_$k && npx hyperframes render -o /home/user/true-scale-shorts/final/$k.mp4 2>&1 | grep -E "MB ·|rror" || true)
done
echo ALL DONE
