// scripts/optimize-images.js
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const IMAGES_DIR = path.join(__dirname, '../public/images');
const ORIGINALS_DIR = path.join(IMAGES_DIR, 'originais'); // Nova pasta
const DATA_FILE = path.join(__dirname, '../src/data/data.js');

// Função recursiva para buscar imagens, ignorando a pasta 'originais'
function getImages(dir, fileList = []) {
  if (!fs.existsSync(dir)) return fileList;
  
  const files = fs.readdirSync(dir);

  files.forEach((file) => {
    const filePath = path.join(dir, file);
    
    // Ignora a própria pasta originais para não processar em loop
    if (filePath === ORIGINALS_DIR) return;

    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      getImages(filePath, fileList);
    } else {
      const ext = path.extname(file).toLowerCase();
      if (['.jpg', '.jpeg', '.png'].includes(ext)) {
        fileList.push(filePath);
      }
    }
  });

  return fileList;
}

async function optimizeImagesAndUpdateData() {
  console.log('🔍 Buscando imagens na pasta public/images...');
  
  if (!fs.existsSync(IMAGES_DIR)) {
    console.error('❌ Pasta public/images não encontrada!');
    return;
  }

  // Cria a pasta 'originais' se ela não existir
  if (!fs.existsSync(ORIGINALS_DIR)) {
    fs.mkdirSync(ORIGINALS_DIR, { recursive: true });
    console.log('📁 Pasta "originais" criada com sucesso.\n');
  }

  const images = getImages(IMAGES_DIR);
  console.log(`📸 Encontradas ${images.length} imagens para otimizar.\n`);

  let successCount = 0;

  for (const imagePath of images) {
    const ext = path.extname(imagePath);
    const fileName = path.basename(imagePath, ext);
    
    // Onde a imagem original será guardada
    const originalNewPath = path.join(ORIGINALS_DIR, `${fileName}${ext}`);
    
    // Onde a imagem webp será gerada (na pasta original da imagem)
    const webpPath = path.join(path.dirname(imagePath), `${fileName}.webp`);

    try {
      // 1. Converte para WebP
      await sharp(imagePath)
        .webp({ quality: 80 })
        .toFile(webpPath);

      console.log(`✅ Convertido: ${path.basename(imagePath)} -> ${fileName}.webp`);

      // 2. Move o arquivo original para a pasta 'originais'
      // Se já existir um arquivo com o mesmo nome lá (de outra subpasta), adiciona um sufixo
      let finalOriginalPath = originalNewPath;
      let counter = 1;
      while (fs.existsSync(finalOriginalPath)) {
        finalOriginalPath = path.join(ORIGINALS_DIR, `${fileName}_${counter}${ext}`);
        counter++;
      }

      fs.renameSync(imagePath, finalOriginalPath);
      console.log(`📦 Original movido para: originais/${path.basename(finalOriginalPath)}\n`);
      
      successCount++;
    } catch (error) {
      console.error(`❌ Erro ao processar ${path.basename(imagePath)}:`, error);
    }
  }

  console.log(`\n🎉 Imagens processadas: ${successCount}.\n`);

  // 3. Atualizar o arquivo data.js
  if (fs.existsSync(DATA_FILE)) {
    console.log(`📝 Atualizando extensões no arquivo: ${path.basename(DATA_FILE)}...`);
    
    try {
      let fileContent = fs.readFileSync(DATA_FILE, 'utf8');
      
      const updatedContent = fileContent.replace(
        /(["'])((?:images|\.\/images)\/[^"']+?)\.(png|jpg|jpeg)\1/gi,
        '$1$2.webp$1'
      );

      fs.writeFileSync(DATA_FILE, updatedContent, 'utf8');
      console.log('✅ Arquivo data.js atualizado com sucesso!');
    } catch (error) {
      console.error('❌ Erro ao atualizar o data.js:', error);
    }
  }

  console.log('\n🏁 Processo finalizado!');
}

optimizeImagesAndUpdateData();