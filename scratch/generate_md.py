
import os
import subprocess

def mask_env(content):
    lines = []
    for line in content.split('\n'):
        if '=' in line:
            key, val = line.split('=', 1)
            lines.append(f"{key}=********")
        else:
            lines.append(line)
    return '\n'.join(lines)

def get_file_content(path):
    try:
        if not os.path.exists(path) or os.path.isdir(path):
            return None
        with open(path, 'r', encoding='utf-8', errors='ignore') as f:
            return f.read()
    except Exception as e:
        return f"Error reading file: {e}"

def generate_markdown():
    output = []
    output.append("# Project: Mealithic\n")
    
    output.append("## 1. Project Structure\n")
    output.append("```\n")
    try:
        # Use find to get project structure (excluding node_modules and hidden files)
        tree = subprocess.check_output(['find', '.', '-maxdepth', '3', '-not', '-path', '*/.*', '-not', '-path', './node_modules*']).decode()
        output.append(tree)
    except Exception as e:
        output.append(f"Error generating structure tree: {e}\n")
    output.append("```\n")
    
    # Define directories to scan
    dirs_to_scan = [
        ('frontend/src', ['tsx', 'ts', 'css']),
        ('backend/src', ['js']),
        ('ml-service/app', ['py']),
        ('database', ['sql'])
    ]
    
    section_map = {
        'frontend/src': '## 2. Frontend Code',
        'backend/src': '## 3. Backend Code',
        'ml-service/app': '## 6. ML Service',
        'database': '## 5. Database / Supabase'
    }

    processed_sections = set()

    for base_dir, extensions in dirs_to_scan:
        section_title = section_map.get(base_dir, f"## Section: {base_dir}")
        if section_title not in processed_sections:
            output.append(f"\n{section_title}\n\n")
            processed_sections.add(section_title)
            
        for root, dirs, files in os.walk(base_dir):
            # Skip hidden and cache dirs
            dirs[:] = [d for d in dirs if not d.startswith('.') and d != '__pycache__']
            
            for file in sorted(files):
                if any(file.endswith(ext) for ext in extensions):
                    file_path = os.path.join(root, file)
                    content = get_file_content(file_path)
                    if content:
                        ext = file.split('.')[-1]
                        lang = ext
                        if ext == 'tsx': lang = 'tsx'
                        elif ext == 'ts': lang = 'typescript'
                        elif ext == 'js': lang = 'javascript'
                        elif ext == 'py': lang = 'python'
                        
                        output.append(f"### File: {file_path}\n")
                        output.append(f"```{lang}\n{content}\n```\n\n")

    # Add a summary section for Services & Logic specifically
    output.append("## 4. Services & Logic Summary\n")
    output.append("Core services found in `backend/src/services/` include:\n")
    try:
        services = sorted([f for f in os.listdir('backend/src/services') if f.endswith('.js')])
        for s in services:
            output.append(f"* {s}\n")
    except:
        output.append("* No services found or directory missing.\n")
    output.append("\n")

    # Configuration
    output.append("## 7. Configuration\n")
    config_files = [
        ('frontend/package.json', 'json'),
        ('backend/package.json', 'json'),
        ('ml-service/requirements.txt', 'text'),
        ('backend/.env', 'text'),
        ('frontend/.env.local', 'text'),
        ('frontend/next.config.ts', 'typescript')
    ]
    for c_path, lang in config_files:
        content = get_file_content(c_path)
        if content:
            if '.env' in c_path:
                content = mask_env(content)
            output.append(f"### File: {c_path}\n")
            output.append(f"```{lang}\n{content}\n```\n\n")
            
    # API Endpoints
    output.append("## 8. API Endpoints\n")
    endpoints = [
        "* /api/auth/signup - User registration",
        "* /api/auth/login - User login",
        "* /api/onboarding/save-preferences - Save user profile and conditions",
        "* /api/meals/generate - Generate 7-day meal plan",
        "* /api/meals/current - Get current meal plan",
        "* /api/meals/log - Log a meal consumed",
        "* /api/recipes/generate/:mealId - Get/Generate AI recipe for a meal",
        "* /api/chatbot/chat - Health nutrition AI chatbot",
        "* /api/swap/meal - Get alternatives for swapping",
        "* /api/swap/confirm - Confirm a meal swap",
        "* /api/temporary/activate - Activate temporary condition (e.g. Fever)",
        "* /api/temporary/active - Get active temporary conditions",
        "* /api/user/profile - Get full user profile",
        "* /api/nutrition/constraints - Get calculated nutrition guardrails",
        "* /api/admin/stats - Admin dashboard statistics"
    ]
    output.append('\n'.join(endpoints) + '\n\n')
    
    # Notes
    output.append("## 9. Notes (Auto-generated)\n")
    notes = [
        "* **Frontend to Backend**: Uses `axios` with a base instance in `frontend/src/services/api.ts`. Authentication via Supabase JWT.",
        "* **Backend to DB**: Uses Supabase Node.js client with `service_role` key and user tokens.",
        "* **AI Integration**: Gemini 2.0 for chatbot and recipes. Scikit-Learn in `ml-service` for preference scoring.",
        "* **Rule Engine**: Merges medical rules with temporary overrides and user goals."
    ]
    output.append('\n'.join(notes) + '\n')

    with open('MEALITHIC_CODEBASE.md', 'w') as f:
        f.write(''.join(output))
    print(f"✅ Successfully generated MEALITHIC_CODEBASE.md ({len(''.join(output))} bytes)")

if __name__ == '__main__':
    generate_markdown()
