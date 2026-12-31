set -e
for img in body{ORM,Color,Normal} head{ORM,Color,Normal} hair; do
  options='-uastc -uastc_level 0'
  case "$img" in
   *ORM) options='-linear -q 150 -comp_level 1';;
   *Normal) options='-linear -uastc -uastc_level 0';;
  esac
  ${BASISU:-/workspace/gokul/materials/package/bin/basisu} -ktx2 -mipmap -max_threads 6 $options -file "$img.png" -output_file "$img.ktx2" > "$img.log"
done
