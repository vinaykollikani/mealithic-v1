import os

def generate_markdown():
    project_name = "Mealithic"
    root_dir = "/Users/vinay/Vinay/Mealithic"
    output_file = os.path.join(root_dir, "MEALITHIC_CODEBASE_GENERATED.md")
    
    exclude_dirs = {'.git', '.next', 'node_modules', 'build', 'dist', '__pycache__', 'venv'}
    exclude_files = {
        'package-lock.json', 'tsconfig.tsbuildinfo', '.DS_Store', 
        'MEALITHIC_CODEBASE.md', 'MEALITHIC_CODEBASE_GENERATED.md'
    }
    exclude_extensions = {'.pkl', '.pyc', '.ico', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.docx', '.pdf'}

    content = []
    content.append(f"# PROJECT: {project_name}\n")
    
    # 1. PROJECT STRUCTURE
    content.append("## 1. PROJECT STRUCTURE\n")
    content.append("```")
    for root, dirs, files in os.walk(root_dir):
        dirs[:] = [d for d in dirs if d not in exclude_dirs]
        level = root.replace(root_dir, '').count(os.sep)
        indent = '  ' * level
        content.append(f"{indent}{os.path.basename(root)}/")
        sub_indent = '  ' * (level + 1)
        for f in files:
            if f not in exclude_files and not any(f.endswith(ext) for ext in exclude_extensions):
                content.append(f"{sub_indent}{f}")
    content.append("```\n")

    # Categories
    frontend_files = []
    backend_files = []
    database_files = []
    config_files = []

    for root, dirs, files in os.walk(root_dir):
        dirs[:] = [d for d in dirs if d not in exclude_dirs]
        for f in files:
            if f in exclude_files or any(f.endswith(ext) for ext in exclude_extensions):
                continue
            
            full_path = os.path.join(root, f)
            rel_path = os.path.relpath(full_path, root_dir)
            
            if rel_path.startswith('frontend/'):
                frontend_files.append((rel_path, full_path))
            elif rel_path.startswith('backend/'):
                backend_files.append((rel_path, full_path))
            elif rel_path.startswith('database/'):
                database_files.append((rel_path, full_path))
            elif f in {'package.json', 'tsconfig.json', 'next.config.ts', 'tailwind.config.ts', 'postcss.config.mjs', 'components.json', 'eslint.config.mjs'}:
                config_files.append((rel_path, full_path))
            else:
                # Other files (TODO.md, readme.md, etc.) could go into config or a generic section
                config_files.append((rel_path, full_path))

    def add_files_to_content(title, files):
        content.append(f"## {title}\n")
        for rel_path, full_path in files:
            ext = os.path.splitext(rel_path)[1].lstrip('.')
            if ext == 'tsx': lang = 'tsx'
            elif ext == 'ts': lang = 'typescript'
            elif ext == 'js': lang = 'javascript'
            elif ext == 'sql': lang = 'sql'
            elif ext == 'json': lang = 'json'
            elif ext == 'md': lang = 'markdown'
            elif ext == 'css': lang = 'css'
            elif ext == 'mjs': lang = 'javascript'
            else: lang = ''
            
            content.append(f"### File: /{rel_path}\n")
            content.append(f"```{lang}")
            try:
                with open(full_path, 'r', encoding='utf-8') as file:
                    content.append(file.read())
            except Exception as e:
                content.append(f"Error reading file: {e}")
            content.append("```\n")

    add_files_to_content("2. FRONTEND CODE", frontend_files)
    add_files_to_content("3. BACKEND CODE", backend_files)
    add_files_to_content("4. DATABASE", database_files)
    add_files_to_content("5. CONFIG FILES", config_files)

    # 6. ENV VARIABLES
    content.append("## 6. ENV VARIABLES (SAFE)\n")
    content.append("* `NEXT_PUBLIC_SUPABASE_URL`\n")
    content.append("* `NEXT_PUBLIC_SUPABASE_ANON_KEY`\n")
    content.append("* `NEXT_PUBLIC_API_URL`\n")
    content.append("* `SUPABASE_SERVICE_ROLE_KEY`\n")
    content.append("* `GEMINI_API_KEY`\n")
    content.append("* `REDIS_URL`\n")
    content.append("* `DATABASE_URL`\n")

    with open(output_file, 'w', encoding='utf-8') as f:
        f.write('\n'.join(content))
    
    print(f"Generated {output_file}")

if __name__ == "__main__":
    generate_markdown()
