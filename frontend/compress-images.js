import sharp from "sharp";
import fs from "fs";
import path from "path";

const inputDir = "./src/assets";
const outputDir = "./src/assets/images-optimized";

if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir);

fs.readdirSync(inputDir).forEach(file => {
  const inputPath = path.join(inputDir, file);
  const outputPath = path.join(outputDir, file);

  sharp(inputPath)
    .jpeg({ quality: 75 })
    .png({ quality: 80 })
    .webp({ quality: 75 })
    .toFile(outputPath)
    .then(() => console.log(`✔ ${file} gecomprimeerd`))
    .catch(err => console.error(err));
});