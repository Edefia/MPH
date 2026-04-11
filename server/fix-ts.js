import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function processDirectory(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      processDirectory(fullPath);
    } else if (fullPath.endsWith('.controller.ts')) {
      let content = fs.readFileSync(fullPath, 'utf-8');
      
      // Fix req.params properties
      content = content.replace(/req\.params\.id(?! as string)/g, 'req.params.id as string');
      content = content.replace(/req\.params\.roomId(?! as string)/g, 'req.params.roomId as string');
      
      // Fix req.query being passed as the second or third argument to services
      content = content.replace(/, req\.query(?![ .a-zA-Z])/g, ', req.query as any');

      fs.writeFileSync(fullPath, content, 'utf-8');
    }
  }
}

processDirectory(path.join(__dirname, 'src', 'modules'));
console.log('Fixed controllers');
