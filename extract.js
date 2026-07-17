const fs = require('fs');

const file = fs.readFileSync('c:\\Users\\dieu-\\.gemini\\antigravity\\brain\\09faebb1-47ab-45c8-9e81-dfe8e6fd15ad\\.system_generated\\logs\\transcript_full.jsonl', 'utf-8');

const lines = file.split('\n');
for (const line of lines) {
  if (line) {
    const obj = JSON.parse(line);
    if (obj.type === 'USER_INPUT' && obj.content && obj.content.includes('FEATURE 2')) {
      fs.writeFileSync('prompt.txt', obj.content);
      console.log('Saved to prompt.txt');
      break;
    }
  }
}
