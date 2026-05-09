const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
    fs.readdirSync(dir).forEach(f => {
        let dirPath = path.join(dir, f);
        let isDirectory = fs.statSync(dirPath).isDirectory();
        isDirectory ? walkDir(dirPath, callback) : callback(path.join(dir, f));
    });
}

walkDir('./src/app', function(filePath) {
    if (filePath.endsWith('.ts')) {
        let content = fs.readFileSync(filePath, 'utf8');
        let oldContent = content;

        // Custom replacements
        // router
        content = content.replace(/from '\.\.\/blog\/blog'/g, "from './blog/blog'");
        content = content.replace(/from '\.\.\/blog\/blog-post'/g, "from './blog-post/blog-post'");
        content = content.replace(/from '\.\/about\/about'/g, "from './pages/about/about'");
        content = content.replace(/from '\.\/home\/home'/g, "from './pages/home/home'");
        content = content.replace(/from '\.\/not-found\/not-found'/g, "from './pages/not-found/not-found'");
        content = content.replace(/from '\.\/custom-title-strategy'/g, "from './core/services/custom-title-strategy.service'");

        // app.ts
        content = content.replace(/from '\.\/reusable\/header\/header'/g, "from './shared/components/header/header'");
        content = content.replace(/from '\.\/reusable\/footer\/footer'/g, "from './shared/components/footer/footer'");
        
        // blog-post.ts
        content = content.replace(/from '\.\.\/app\/reusable\/page\/page'/g, "from '../../shared/components/page/page'");
        content = content.replace(/from '\.\/blog\.data'/g, "from '../../core/models/blog.model'");
        
        // blog.ts
        content = content.replace(/from '\.\/blog\.data'/g, "from '../../core/models/blog.model'");

        if (content !== oldContent) {
            fs.writeFileSync(filePath, content, 'utf8');
            console.log('Updated', filePath);
        }
    }
});